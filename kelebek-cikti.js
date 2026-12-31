// 26 Aralık 2026: Kelebek sınav çıktıları — yalnız idare (bas / yonetici). Kelebek planındaki her öğrencinin kâğıdına
// adı, numarası, sınıfı, dersi, salonu ve sırası yazılır; çıktı salon salon, kapak sayfasıyla ve sıra sırasına dizili gelir.
// GÜVENLİK: soru PDF'leri hiçbir ağ isteğine girmez. Dosya tarayıcıda okunur (FileReader / arrayBuffer), yalnız bu sekmenin
// belleğinde durur, çıktı burada üretilip indirilir; sekme kapanınca silinir. Sunucuya (umal_ayarlar 'kbcikti_<tarih>_<ders>')
// yalnız salonların basıldı / zarflandı durumu yazılır. Sorulara ve sayfa düzenine dokunulmaz, sayfa ölçeklenmez.
// Kâğıttaki "Adı ve Soyadı / Sınıfı-Şubesi / Numarası" yazıları her yüklemede PDF'in metninden bulunur (sabit yer yok);
// (29 Aralık 2026: zümre başkanının kendi cihazından yüklediği kâğıt sunucuda şifreli durur; yalnız idare ve baskı görevlisi açar.
// Bilgisayardan elle yüklenen PDF eskisi gibi hiçbir yere gönderilmez. Şifreleme: sinav-kagidi.js)
// bulunamazsa tahmin edilmez, bilgiler yalnız boş kenardaki ince satıra yazılır ve bu açıkça söylenir. Her kâğıt türünün
// ilk kâğıdı onaylanmadan o tür basılmaz.
window.UmalKbCikti = (() => {
  const MM = 72 / 25.4, SERIT_H = 4.4, SERIT_KENAR = 4.3, SERIT_GEREK = 10;   // mm: satır yüksekliği, kâğıt kenarından uzaklık, gereken boş kenar
  const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  const KISA_GUN = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
  const tarihYaz = (t, gun) => { const d = new Date(t + 'T12:00:00'); return `${d.getDate()} ${AYLAR[d.getMonth()]} ${d.getFullYear()}${gun ? ' ' + GUNLER[d.getDay()] : ''}`; };
  const trk = s => String(s || '').toLocaleLowerCase('tr-TR');

  // ------------------------------------------------------------------ Motor (DOM'suz kısımlar; deneme betiği de bunları kullanır)
  // Metin satırlarını kur: pdf.js öğeleri aynı taban çizgisinde (±2 pt) birleşir; her harfin x yeri öğe genişliğinden paylaştırılır.
  // 29 Aralık 2026: harflerin yaklaşık genişliği (Helvetica, 1/1000 em); bir öğedeki harf sonlarını orantılı bulmak için
  const HG = c => ' .,:;!|\'iıIİljft'.includes(c) ? 250 : 'r-()/'.includes(c) ? 333 : 'mwMW'.includes(c) ? 850 : c === '_' ? 556 : /[0-9]/.test(c) ? 556 : c === c.toLocaleLowerCase('tr-TR') ? 530 : 680;
  function satirlar(items) {
    const L = [];
    for (const it of items) {
      const s = it.str || ''; if (!s.trim()) continue;
      const x = it.transform[4], y = it.transform[5], fs = Math.abs(it.transform[3]) || it.height || 10, w = it.width || 0;
      let r = L.find(l => Math.abs(l.y - y) < 2); if (!r) { r = { y, fs, p: [] }; L.push(r); }
      r.p.push({ x, w, s, fs });
    }
    for (const r of L) {
      r.p.sort((a, b) => a.x - b.x); let t = '', xs = [], fss = [];
      for (const p of r.p) {
        if (t && xs.length && p.x - xs[xs.length - 1] > 1) { t += ' '; xs.push(p.x); fss.push(p.fs); }
        const top = [...p.s].reduce((a, c) => a + HG(c), 0) || 1; let b = 0;
        for (let i = 0; i < p.s.length; i++) { t += p.s[i]; b += HG(p.s[i]); xs.push(p.x + p.w * b / top); fss.push(p.fs); }
      }
      r.t = t; r.xs = xs; r.fss = fss;   // xs[i]: i. harfin bittiği x; fss[i]: o harfin boyu (aynı satırda büyük başlık olsa da etiketin kendi boyu kullanılır)
      r.x0 = r.p.length ? r.p[0].x : 0;
    }
    return L.sort((a, b) => b.y - a.y);
  }
  // pdf.js metin öğelerini kâğıdın görünen düzenine çevirir (sayfa /Rotate ile döndürülmüşse ya da CropBox kaydırılmışsa).
  // vt: getViewport({scale:1}).transform, vh: görünen yükseklik. Dönen öğelerde x, y görünen kâğıtta, alt sol köşe 0,0.
  function gorunenOgeler(items, vt, vh) {
    return items.map(it => { const t = it.transform, m = [vt[0] * t[0] + vt[2] * t[1], vt[1] * t[0] + vt[3] * t[1], vt[0] * t[2] + vt[2] * t[3], vt[1] * t[2] + vt[3] * t[3], vt[0] * t[4] + vt[2] * t[5] + vt[4], vt[1] * t[4] + vt[3] * t[5] + vt[5]];
      const yatay = Math.abs(m[1]) < 0.01 * Math.abs(m[0]) && m[0] > 0, fs = Math.hypot(m[2], m[3]) || it.height || 10;
      return { str: yatay ? it.str : '', width: it.width, height: it.height, transform: [fs, 0, 0, fs, m[4], vh - m[5]] }; });   // yatay okunmayan yazı etiket sayılmaz
  }
  const ETIKET = {
    sinifno: /s[ıi]n[ıi]f[ıi]?\s*([-–\/]|\s+ve\s+)\s*(okul\s+)?(no|numaras[ıi]|numara)\s*:/i,   // "Sınıf-No:", "Sınıfı ve Numarası:" gibi tek alan: "10-B / 123" yazılır
    ad: /ad[ıi]\s*[-–]?\s*(ve\s*)?soyad[ıi]\s*:?|ad\s*[-–]?\s*soyad\s*:?|öğrencinin\s+ad[ıi](\s*(ve\s*)?soyad[ıi])?\s*:|(^|\s)isim(\s*[-–\/]?\s*soyisim)?\s*:/i,
    sinif: /s[ıi]n[ıi]f[ıi]?\s*(\/\s*şube(si)?)?\s*:|(^|\s)şube(si)?\s*:/i,
    adYalniz: /(^|\s)ad[ıi]?\s*:/i, soyad: /(^|\s)soyad[ıi]?\s*:/i,   // "AD: ...  SOYAD: ..." ayrı alanlar (ikisi aynı satırdaysa)
    sinifKutu: /(^|\s)s[ıi]n[ıi]f[ıi]?(?=\s|$)/i, noKutu: /(^|\s)(no|numaras[ıi]|numara)(?=\s|$)/i,   // iki noktasız çizelge başlığı: yalnız ad satırında ve sağında kutu çizgisi varsa
    no: /(öğrenci\s*)?(numaras[ıi]|no|numara)\s*:/i,
  };
  // 31 Aralık 2026 (Özgür Can: "sınıfı bile yazsa şubesi bile yazsa anlasın"): öğretmenin yazdığı başka biçimler de alan sayılır — eskiler aynen durur, bunlar ek.
  // Sınıfınız / Şb. / Sınıf-Şube-No / Şube/No / No. / Nu / Numaranız / Adınız Soyadınız; iki nokta yerine noktalı ya da alt çizgili boşluk ("Sınıfı ........").
  { const S = 's[ıi]n[ıi]f(?:[ıi]n[ıi]z|[ıi])?', SB = '(?:şube(?:si|niz)?|şb\\.?)', N = '(?:no\\.?|nu\\.?|numaras[ıi]|numara(?:n[ıi]z)?)', AY = '\\s*(?:[-–\\/]|\\s+ve\\s+|\\s)\\s*', SON = '\\s*(?::|(?=\\s*[.…_]{3,}))';
    const ek = (k, src) => { ETIKET[k] = new RegExp(ETIKET[k].source + '|' + src, 'i'); };
    ek('sinifno', `(^|\\s)(?:${S}(?:${AY}${SB})?|${SB})${AY}(?:okul\\s+)?${N}${SON}`);
    ek('sinif', `(^|\\s)${S}(?:${AY}${SB})?${SON}|(^|\\s)${SB}${SON}`);
    ek('no', `(^|\\s)(?:okul\\s+|öğrenci\\s+)?(?:no\\.|nu\\.?|numaran[ıi]z)\\s*:|(^|\\s)(?:okul\\s+|öğrenci\\s+)?${N}(?=\\s*[.…_]{3,})`);
    ek('ad', `ad[ıi]n[ıi]z\\s*[-–]?\\s*(ve\\s*)?soyad[ıi]n[ıi]z\\s*:?`);
    ek('sinifKutu', `(^|\\s)(?:s[ıi]n[ıi]f[ıi]n[ıi]z|şube(?:si)?|şb\\.?)(?=\\s|$)`); }
  // Kâğıdın üst %45'inde etiketleri arar. Dönen: { ad: {x, y, maxX, fs}, ... } (PDF noktası; y taban çizgisi)
  // Ad yeri bulunmazsa hiçbir alan kullanılmaz (bilgilerin hepsi ince satıra). Sınıf ve numara yalnız ad yerinin
  // çevresinde (başlık bandında) aranır: soru metnindeki "kütle numarası:" gibi yazılar alan sanılmaz.
  function etiketBul(items, sayfaW, sayfaH) {
    const L = satirlar(items).filter(l => l.y > sayfaH * 0.55), sonuc = {}, bulundu = [];
    const ara = (k, re, uygun) => {
      for (const l of L) {
        if (uygun && !uygun(l)) continue;
        const t = trk(l.t); re.lastIndex = 0; let m;
        const g = new RegExp(re.source, 'gi');
        while ((m = g.exec(t))) {
          let bas = m.index; while (/\s/.test(t[bas]) && bas < m.index + m[0].length - 1) bas++; let son = m.index + m[0].length - 1; while (son > bas && /\s/.test(t[son])) son--;   // sondaki boşluk etikete sayılmaz
          if (uygun && sonuc.ad && Math.abs(l.y - sonuc.ad.y) >= 2 && !(sonuc.soyad && Math.abs(l.y - sonuc.soyad.y) < 2) && bas > 0) continue;   // ad satırında değilse ancak satır başındaki etiket olur (alt alta yazılmış başlık); cümle içi "numarası:" sayılmaz
          if (bulundu.some(b => b.l === l && bas <= b.son && son >= b.bas)) continue;   // başka etiketin parçası (ör. "Sınıf-No")
          if (/(öğretmen|ogretmen|veli|gözetmen|gozetmen|denetmen|müdür|mudur|yetkili|sorumlu|hazırlayan|hazirlayan|onaylayan|komisyon|üye|uye|kontrol\s+eden)\S*\s*$/i.test(t.slice(Math.max(0, bas - 30), bas))) continue;   // 30 Aralık 2026: "Öğretmenin Adı Soyadı:", "Gözetmen No:" öğrencinin yeri değil
          const xBas = bas > 0 ? l.xs[bas - 1] : l.x0, xSon = l.xs[son];
          bulundu.push({ l, bas, son }); sonuc[k] = { x: xSon + 3, y: l.y, fs: (l.fss && l.fss[son]) || l.fs, xBas, iki: t[son] === ':', satir: l }; return;
        }
      }
    };
    ara('ad', ETIKET.ad);
    if (!sonuc.ad) {   // "AD:" ve "SOYAD:" aynı satırda ayrı ayrıysa: adlar AD'a, soyadı SOYAD'a
      ara('soyad', ETIKET.soyad); if (!sonuc.soyad) return {};
      ara('ad', ETIKET.adYalniz, l => Math.abs(l.y - sonuc.soyad.y) < 2 || (l.y - sonuc.soyad.y > 2 && l.y - sonuc.soyad.y < sonuc.soyad.fs * 2.6)); if (!sonuc.ad) return {};   // aynı satırda ya da hemen üst satırda
    }
    const yakin = l => Math.abs(l.y - sonuc.ad.y) <= Math.max(48, sonuc.ad.fs * 5), adSatiri = l => Math.abs(l.y - sonuc.ad.y) < 2;
    ara('sinifno', ETIKET.sinifno, yakin);
    if (!sonuc.sinifno) { ara('sinif', ETIKET.sinif, yakin); ara('no', ETIKET.no, yakin); }
    if (!sonuc.sinifno && !sonuc.sinif) { ara('sinif', ETIKET.sinifKutu, adSatiri); if (sonuc.sinif) sonuc.sinif.kutuGerek = true; }
    if (!sonuc.sinifno && !sonuc.no) { ara('no', ETIKET.noKutu, adSatiri); if (sonuc.no) sonuc.no.kutuGerek = true; }
    // her alanın sağ sınırı: aynı satırda kendisinden sonraki etiketin başı, yoksa sayfa kenarı
    for (const a of Object.values(sonuc)) {
      const sonraki = Object.values(sonuc).filter(b => b !== a && Math.abs(b.y - a.y) < 2 && b.xBas > a.x).map(b => b.xBas);
      a.maxX = (sonraki.length ? Math.min(...sonraki) : sayfaW - 28) - 4; delete a.satir;
    }
    return sonuc;
  }
  // Etiketin hemen sağında bir kutu ya da çizelge çizgisi varsa yazıyı onun içine al (ad kutu çizgisine binmesin).
  // karanlik(x, y): görünen kâğıtta o nokta koyu mu (y aşağıdan). Dik çizgi: yazı yüksekliği boyunca koyu sütun.
  function kutuKaydir(alanlar, karanlik) {
    const kapli = (x0, x1, y) => { let k = 0, n = 0; for (let x = x0; x <= x1; x += 1) { n++; if (karanlik(x, y)) k++; } return n ? k / n : 0; };
    for (const [ad, a] of Object.entries(alanlar)) {
      const y0 = a.y - a.fs * 0.3, y1 = a.y + a.fs * 0.95, n = 12;
      const dik = x => { let k = 0; for (let i = 0; i <= n; i++) if (karanlik(x, y0 + (y1 - y0) * i / n)) k++; return k / (n + 1) > 0.8; };
      let kutu = false;
      for (let x = a.x - 2; x < a.x + 30 && x < a.maxX; x += 0.5) if (dik(x)) { let e = x; while (e < x + 4 && dik(e + 0.5)) e += 0.5; a.x = e + 3; kutu = true; break; }
      const zemin = []; for (let x = a.x + 2; x < Math.min(a.x + 60, a.maxX); x += 3) for (const dy of [a.fs * 0.2, a.fs * 0.5]) zemin.push(karanlik(x, a.y + dy));
      if (zemin.length && zemin.filter(Boolean).length / zemin.length > 0.7) { a.acik = true; continue; }   // koyu zeminli başlık: yazı beyaz
      // etiket çizginin altındaysa (altyazı biçimi) ve sağında yazı çizgisi yoksa değer çizginin üstüne yazılır
      // etiketin hemen altında ya da üstünde, etiketle aynı yerden başlayan bir yazı çizgisi varsa ve etiketin sağında çizgi yoksa değer o çizginin üstüne yazılır
      // (çizgi etiketin başından sola taşıyorsa bir kutunun kenarıdır, sayılmaz)
      // 29 Aralık 2026: etiket bir kutunun sol üst köşesinde küçük yazılmışsa (solunda kutu kenarı, üstünde kutu çizgisi) değer etiketin altına, kutunun içine yazılır
      if (!kutu && a.xBas != null && !a.iki && a.fs <= 8.5) {   // iki noktalı etiketin değeri sağına yazılır; bu yalnız küçük, iki noktasız kutu başlığı içindir
        const solKenar = (() => { for (let x = a.xBas - 1; x > a.xBas - 9; x -= 0.5) if (dik(x)) return x; return null; })();
        let ustC = null; for (let y = a.y + a.fs * 0.8; y < a.y + a.fs * 2.2 && ustC == null; y += 0.5) if (kapli(a.xBas, a.xBas + 40, y) > 0.9) ustC = y;
        if (solKenar != null && ustC != null) {
          let altC = null; for (let y = a.y - 2; y > a.y - 60 && altC == null; y -= 0.5) if (kapli(a.xBas, a.xBas + 40, y) > 0.9) altC = y;
          if (altC != null && a.y - altC >= 14) {
            const yy = altC + 4; let sag = a.xBas + 40; while (sag < a.maxX + 200 && !karanlik(sag, yy + 4) && !karanlik(sag + 0.5, yy + 4)) sag += 0.5;
            if (kapli(a.xBas + 2, Math.min(sag - 2, a.xBas + 120), yy + 5) < 0.05) { a.x = a.xBas + 1; a.y = yy; a.maxX = sag - 3; kutu = true; }
            else { delete alanlar[ad]; continue; }   // kutunun içi boş değil: emin değil
          }
        }
      }
      // 29 Aralık 2026: etiket bir çizelgenin üst (başlık) satırındaysa (hemen altındaki çizgi etiketin solundan da geçiyor) değer alttaki boş hücreye yazılır
      if (!kutu && a.xBas != null) {
        const tam = y => kapli(a.xBas - 3, a.xBas + 60, y) > 0.9;
        let ust = null; for (let y = a.y - 0.5; y > a.y - a.fs * 0.8 && ust == null; y -= 0.5) if (tam(y)) ust = y;
        if (ust != null) {
          let alt = null; for (let y = ust - a.fs * 1.1; y > ust - a.fs * 3.2 && alt == null; y -= 0.5) if (tam(y)) alt = y;
          const ic = alt != null ? (ust + alt) / 2 : null;
          if (alt != null && kapli(a.xBas + 2, a.xBas + 60, ic) < 0.1) {
            let son = a.xBas + 60; while (son < a.maxX + 200 && !karanlik(son, ic) && !karanlik(son + 1, ic)) son += 1;
            a.x = a.xBas + 1; a.y = alt + 3; a.maxX = son - 3; kutu = true;
          }
        }
      }
      if (!kutu && a.xBas != null && Math.max(kapli(a.x, a.x + 50, a.y - 1.5), kapli(a.x, a.x + 50, a.y - 3)) < 0.3) {
        // 29 Aralık 2026: etiketin hemen solunda bir kutu kenarı varsa etiket bir kutunun içindedir; üstteki çizgi o kutunun kenarıdır, yazı yeri değil
        const kutuIci = [a.y + a.fs * 0.35, a.y + 1].some(yy => { for (let x = a.xBas - 14; x < a.xBas - 1; x += 0.5) if (karanlik(x, yy)) return true; return false; });
        const cizgi = y => !kutuIci && kapli(a.xBas, a.xBas + 60, y) > 0.9 && !karanlik(a.xBas - 2, y) && !karanlik(a.xBas - 3, y) && !karanlik(a.xBas - 5, y);
        const yer = y => { let son = a.xBas + 60; while (son < a.maxX + 200 && (karanlik(son + 1, y) || karanlik(son + 2, y))) son += 1; a.x = a.xBas + 1; a.y = y + 2.5; a.maxX = son - 2; kutu = true; };
        let bulundu = false;
        for (let y = a.y + a.fs * 0.9; y < a.y + a.fs * 3 && !bulundu; y += 0.5) if (cizgi(y)) { yer(y); bulundu = true; }   // çizgi üstte, etiket altında
        for (let y = a.y - a.fs * 0.6; y > a.y - a.fs * 2.8 && !bulundu; y -= 0.5) if (cizgi(y)) { yer(y); bulundu = true; }   // etiket üstte, çizgi altında
      }
      if (a.kutuGerek && !kutu) delete alanlar[ad];   // iki noktasız "SINIFI", "NO": ancak kutusu ya da üstünde çizgisi varsa yazılır
      // 29 Aralık 2026 (Ahmet: "hata istemiyorum"): yer emin değilse yazılmaz, bilgi ince satıra gider ve ekran söyler.
      // Etiketin hemen sağı boş olmalı; çizgi, nokta ya da alt çizgi varsa etiketin hemen ardından başlamalı (biraz ötede başlayan çizgi başka alanındır)
      else if (!kutu && !a.acik && alanlar[ad]) {
        const son = Math.min(a.x + 40, a.maxX); let d = null, yazi = false;
        for (let x = a.x - 1; x < son && d == null; x += 0.5) if ([a.y - 3, a.y - 1.5, a.y - 0.5].some(y => karanlik(x, y))) d = x;
        for (let x = a.x; x < Math.min(d == null ? son : d, a.x + 30) && !yazi; x += 0.5) for (const f of [0.25, 0.45, 0.65]) if (karanlik(x, a.y + 2 + a.fs * f)) { yazi = true; break; }
        if (yazi || (d != null && d - a.x > 7)) { delete alanlar[ad]; continue; }
      }
      if (!alanlar[ad] || a.acik) continue;
      // değerin sağ sınırı: yazı yerinin içindeki ilk dik çizgi (kutu ya da hücre kenarı) ya da başka bir yazı; uzun ad ona binmesin
      const dikY = x => { let k = 0; for (let i = 0; i <= 12; i++) if (karanlik(x, a.y - a.fs * 0.3 + a.fs * 1.25 * i / 12)) k++; return k / 13 > 0.8; };
      for (let x = a.x + 2; x < a.maxX; x += 0.5) if (dikY(x) || [0.25, 0.45, 0.65].some(f => karanlik(x, a.y + 2 + a.fs * f))) { a.maxX = x - 3; break; }
      // noktalı ya da alt çizgili yazı satırı tam taban çizgisindeyse değer biraz yukarı yazılır (noktalara binmesin)
      const nk = []; for (let x = a.x + 2; x < Math.min(a.x + 60, a.maxX); x += 1) nk.push(karanlik(x, a.y + 0.6) || karanlik(x, a.y + 1.2));
      if (nk.length && nk.filter(Boolean).length / nk.length > 0.15) a.y += 2;
    }
    const A = alanlar.ad;   // 29 Aralık 2026: yazacak yeri olmayan alan
    if (A && A.maxX - A.x < 30) {
      const yan = Object.entries(alanlar).find(([k, b]) => k !== 'ad' && k !== 'soyad' && Math.abs(b.y - A.y) < 2 && b.x > A.x && b.x - A.maxX < 60 && b.maxX - b.x >= 60);
      if (yan) { A.x = yan[1].x; A.maxX = yan[1].maxX; delete alanlar[yan[0]]; }   // birleşik etiket: ad çizgiye, sınıf ve numara ince satıra
    }
    for (const [k, a] of Object.entries(alanlar)) if (a.maxX - a.x < 18) delete alanlar[k];
    if (!alanlar.ad) for (const k of Object.keys(alanlar)) delete alanlar[k];   // ad yeri yoksa bilgilerin hepsi ince satıra
    return alanlar;
  }
  // Başlıkta yazan sınıf ve ders, Kelebek'teki kâğıt türüyle tutuyor mu (yalnız uyarı; karar idarecinin)
  function baslikKontrol(metin, ders, sv) {
    const t = trk(metin).replace(/\s+/g, ' '), tt = t + ' ' + t.replace(/\s+/g, ''), d = trk(ders).replace(/^s\.\s*/, 'seçmeli ');   // tt: harf aralıklı başlık için boşluksuz hâli de
    const svler = [...t.matchAll(/(\d{1,2})\s*\.?\s*s[ıi]n[ıi]f(?![ıi]?\s*:)/g)].map(m => m[1]);
    if (svler.length && !svler.includes(String(sv))) return `Başlıkta ${[...new Set(svler)].join(', ')}. sınıf yazıyor; bu kâğıt ${sv}. sınıf için.`;
    const anlamli = d.split(/\s+/).filter(w => w.length > 3 && !['seçmeli', 'dersi', 'temel', 'uygulamaları'].includes(w));
    const ii = x => x.replace(/ı/g, 'i'), tti = ii(tt);   // 30 Aralık 2026: Türkçe olmayan klavyede yazılan "FIZIK" (noktasız I) da "Fizik" sayılır
    if (anlamli.length && anlamli.filter(w => tti.includes(ii(w.slice(0, Math.max(4, w.length - 2))))).length < Math.ceil(anlamli.length * 0.6)) return `Başlıkta "${ders}" adı geçmiyor; doğru kâğıt olduğunu kontrol edin.`;
    if (/temel/.test(d) !== /temel ?matematik/.test(tt) && /matematik/.test(d)) return /temel/.test(d) ? 'Başlıkta "Temel" yazmıyor; Seçmeli Matematik kâğıdı olabilir.' : 'Başlıkta "Temel Matematik" yazıyor; bu kâğıt Temel Matematik için değil.';
    return null;
  }

  // Salonun imzası: öğrenci, sıra ve ders değişirse değişir (basımdan sonra plan değiştiyse anlaşılsın)
  function salonImza(L) {
    let h = 2166136261; const t = L.map(r => `${r.no}:${r.sira}:${r.ders}`).sort().join('|');
    for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(36);
  }
  // Basılacak kâğıtların listesi: salon salon, sıra sırasına
  function dizilim(plan, salonlar, seviye) {
    const out = [];
    for (const s of salonlar) {
      const L = (plan.salonlar[s] || []).slice().sort((a, b) => a.sira - b.sira);
      L.forEach((r, i) => out.push({ salon: s, k: i + 1, n: L.length, sira: r.sira, no: String(r.no), ad: r.ad, sinif: r.sinif, ders: r.ders, sv: seviye(r.sinif), tur: r.ders + '|' + seviye(r.sinif) }));
    }
    return out;
  }
  // Çıktı PDF'i. K: { [tur]: { bayt, sayfalar:[{w,h,ust,alt}], alanlar, dx, dy } } · liste: dizilim() · F: { fontkit, normal, kalin } (TTF baytları)
  // A: { tarih, dersNo, kod, okul, gozcu: {salon: ad}, yedek, cift, kapak } · ilerle(i, n). Yazılar vektör (gömülü yazı tipi), resim yok: dosya küçük kalır.
  async function pdfUret(PDFLib, K, liste, F, A, ilerle) {
    const { PDFDocument, rgb, degrees } = PDFLib, doc = await PDFDocument.create(), kaynak = {}, gomulu = {}, SIYAH = rgb(0, 0, 0), BEYAZ = rgb(1, 1, 1), GRI = rgb(0.9, 0.9, 0.9);
    doc.registerFontkit(F.fontkit); const fN = await doc.embedFont(F.normal, { subset: true }), fB = await doc.embedFont(F.kalin, { subset: true });
    const tarihM = `${tarihYaz(A.tarih, true)} · ${A.dersNo}. ders`;
    async function sayfalarAl(tur) {
      if (!gomulu[tur]) { if (!kaynak[tur]) kaynak[tur] = await PDFDocument.load(K[tur].bayt, { ignoreEncryption: true });
        gomulu[tur] = await gom(doc, kaynak[tur]); }   // her soru sayfası dosyaya bir kez girer, her öğrencide yeniden kullanılır
      return gomulu[tur];
    }
    const sigdir = (t, f, pt, w) => { if (f.widthOfTextAtSize(t, pt) <= w) return t; while (t.length > 2 && f.widthOfTextAtSize(t + '…', pt) > w) t = t.slice(0, -1); return t.trimEnd() + '…'; };
    // ince satır: üst kenar yeterliyse üstte, değilse altta; ikisi de yetmiyorsa yazılmaz (soru alanına asla girmez)
    function serit(p, b, sol, sag) {
      const w = Math.min(182 * MM, b.w - 20 * MM), x = (b.w - w) / 2, h = SERIT_H * MM;
      let y; if (b.ust >= SERIT_GEREK) y = b.h - (SERIT_KENAR + SERIT_H) * MM; else if (b.alt >= SERIT_GEREK) y = SERIT_KENAR * MM; else return;
      p.drawRectangle({ x, y, width: w, height: h, color: BEYAZ, borderColor: SIYAH, borderWidth: 0.6 });
      const bw = Math.max(31 * MM, fB.widthOfTextAtSize(sag, 7.5) + 4 * MM);
      p.drawRectangle({ x: x + w - bw, y, width: bw, height: h, color: SIYAH });
      p.drawText(sag, { x: x + w - bw / 2 - fB.widthOfTextAtSize(sag, 7.5) / 2, y: y + h / 2 - 2.6, size: 7.5, font: fB, color: BEYAZ });
      let xx = x + 2 * MM; const sinir = x + w - bw - 2 * MM;
      for (const [t, kalin] of sol) { const f = kalin ? fB : fN, pt = kalin ? 7.5 : 7; if (xx >= sinir) break; const s = sigdir(t, f, pt, sinir - xx);
        p.drawText(s, { x: xx, y: y + h / 2 - 2.5, size: pt, font: f, color: SIYAH }); xx += f.widthOfTextAtSize(s, pt); }
    }
    function kapak(salon, L) {   // salon kapağı (zarfın üstüne gelecek sayfa)
      const p = doc.addPage([595.28, 841.89]), H = 841.89, x = 15 * MM, gen = 595.28 - 2 * x, T = (t, xx, yy, pt, f, c) => p.drawText(t, { x: xx, y: yy, size: pt, font: f, color: c || SIYAH });
      p.drawRectangle({ x, y: H - 62 * MM, width: gen, height: 47 * MM, color: SIYAH });
      T(`${salon} salonu`, x + 7 * MM, H - 36 * MM, 40, fB, BEYAZ); T(`${L.length} kâğıt  ·  ${tarihM}`, x + 7 * MM, H - 48 * MM, 16, fB, BEYAZ);
      T(sigdir(`${(A.gozcu || {})[salon] ? 'Gözcü: ' + A.gozcu[salon] + '  ·  ' : ''}Plan kodu ${A.kod}`, fN, 11, gen - 14 * MM), x + 7 * MM, H - 57 * MM, 11, fN, BEYAZ);
      const say = {}; L.forEach(r => { const a = `${r.dersAd} · ${r.sv}. sınıf`; say[a] = (say[a] || 0) + 1; });
      let y = H - 75 * MM; T('Bu zarftaki kâğıtlar', x, y, 14, fB); y -= 4 * MM;
      for (const [a, n] of Object.entries(say).sort((p_, q) => q[1] - p_[1])) {
        y -= 9 * MM; p.drawRectangle({ x, y, width: gen, height: 9 * MM, borderColor: SIYAH, borderWidth: 1 }); T(a, x + 3 * MM, y + 2.7 * MM, 13, fN);
        const t = `${n} kâğıt`; T(t, x + gen - 3 * MM - fB.widthOfTextAtSize(t, 13), y + 2.7 * MM, 13, fB);
      }
      y -= 10 * MM; p.drawRectangle({ x, y, width: gen, height: 10 * MM, color: SIYAH }); T('Toplam', x + 3 * MM, y + 3 * MM, 14, fB, BEYAZ);
      const tt = `${L.length} kâğıt`; T(tt, x + gen - 3 * MM - fB.widthOfTextAtSize(tt, 14), y + 3 * MM, 14, fB, BEYAZ);
      y -= 9 * MM; T('Kâğıtlar sıra numarasına göre dizildi; en üstteki kâğıt en küçük sıra numarası.', x, y, 11, fN);
      y -= 10 * MM; T('Dizilim', x, y, 14, fB); y -= 3 * MM;
      const yar = Math.ceil(L.length / 2), rh = Math.min(6.6 * MM, (y - 15 * MM) / yar), cw = gen / 2, fs = Math.min(9, rh * 0.62);
      L.forEach((r, i) => { const cc = Math.floor(i / yar), rr = i % yar, xx = x + cc * cw, yy = y - (rr + 1) * rh;
        if (rr % 2 === 0) p.drawRectangle({ x: xx, y: yy, width: cw - 2 * MM, height: rh, color: GRI });
        const t = `${String(r.kisa).replace(/^Seçmeli Temel Matematik$/, 'S. Temel Mat.').replace(/^Seçmeli /, 'S. ').replace(/^Sağlık Bilgisi.*/, 'Sağlık')} ${r.sv}`, tw = fN.widthOfTextAtSize(t, fs * 0.9);   // ad, sağdaki ders adına binmesin
        T(`${r.k}/${r.n}`, xx + 1.5 * MM, yy + rh * 0.3, fs, fB); T(sigdir(`Sıra ${r.sira}  ${r.adY}`, fN, fs, cw - 13 * MM - 4 * MM - tw - 3 * MM), xx + 13 * MM, yy + rh * 0.3, fs, fN);
        T(t, xx + cw - 4 * MM - tw, yy + rh * 0.3, fs * 0.9, fN); });
    }
    const salonSay = {}; liste.forEach(r => { (salonSay[r.salon] = salonSay[r.salon] || []).push(r); });
    let sonSalon = null, i = 0;
    for (const r of liste) {
      if (r.salon !== sonSalon) { sonSalon = r.salon; if (A.kapak !== false) { kapak(r.salon, salonSay[r.salon]); if (A.cift) doc.addPage([595.28, 841.89]); } }   // arkalı önlüde kapağın arkası boş kalır, ilk öğrenci yeni kâğıda
      const ki = K[r.tur], E = await sayfalarAl(r.tur), al = ki.alanlar || {}, alanVar = !!(al.ad && (al.sinifno || (al.sinif && al.no)));   // bir bilgi kâğıtta yeri yoksa hepsi ince satıra da yazılır
      const kutu = `${r.salon} salonu · sıra ${r.sira}`, dersY = `${r.dersAd} · ${r.sv}. sınıf`, kisiY = [[r.adY, 1], [`  ·  No ${r.no}  ·  ${r.sinif}     ${dersY}`, 0]];
      const adP = r.adY.split(' '), yaz = [];   // kâğıttaki alanlara yazılacaklar (önce sığıyor mu bakılır)
      let sigmadi = false;
      for (const [k, deger] of al.soyad ? [['ad', adP.slice(0, -1).join(' ') || r.adY], ['soyad', adP.length > 1 ? adP[adP.length - 1] : ''], ['sinif', r.sinif], ['no', r.no], ['sinifno', `${r.sinif} / ${r.no}`]] : [['ad', r.adY], ['sinif', r.sinif], ['no', r.no], ['sinifno', `${r.sinif} / ${r.no}`]]) {
        const a = al[k]; if (!a || !deger) continue; let pt = Math.min(11, Math.max(8, a.fs * 1.05));
        while (pt > 5.5 && fB.widthOfTextAtSize(deger, pt) > a.maxX - a.x) pt -= 0.25;
        if (fB.widthOfTextAtSize(deger, pt) > a.maxX - a.x + 1) { sigmadi = true; continue; }   // en küçük boyda da sığmıyor: yanındaki yazıya binmesin, ince satıra
        yaz.push({ deger, x: a.x + (ki.dx || 0), y: a.y + 1.2 + (ki.dy || 0), size: pt, color: a.acik ? BEYAZ : SIYAH });
      }
      for (let j = 0; j < E.length; j++) {
        const e = E[j], p = koy(doc, e, degrees), b = ki.sayfalar[j] || ki.sayfalar[ki.sayfalar.length - 1];   // ölçek 1: soru sayfası aynen
        if (j === 0) serit(p, b, alanVar && !sigmadi ? [[dersY, 1], [`     ${tarihM}     kâğıt ${r.k}/${r.n}`, 0]] : kisiY.concat([[`     ${tarihM}`, 0]]), kutu);
        else serit(p, b, kisiY, kutu);
        if (j === 0) for (const y of yaz) p.drawText(y.deger, { x: y.x, y: y.y, size: y.size, font: fB, color: y.color });
      }
      if (A.cift && E.length % 2) doc.addPage(E[0].boy);   // arkalı önlü basımda her öğrenci yeni kâğıttan başlasın (isteğe bağlı)
      const sonr = liste[i + 1];
      if (A.yedek > 0 && (!sonr || sonr.salon !== r.salon)) {   // salon sonunda adsız yedek kâğıt (yalnız salon yazılı)
        for (const tur of [...new Set(salonSay[r.salon].map(x => x.tur))]) for (let y = 0; y < A.yedek; y++) {
          const ky = K[tur], Ey = await sayfalarAl(tur), ilk = salonSay[r.salon].find(x => x.tur === tur);
          for (let j = 0; j < Ey.length; j++) { const p = koy(doc, Ey[j], degrees);
            if (j === 0) serit(p, ky.sayfalar[0], [[`${ilk.dersAd} · ${ilk.sv}. sınıf`, 1], [`     ${tarihM}     yedek kâğıt`, 0]], `${r.salon} salonu · yedek`); }
          if (A.cift && Ey.length % 2) doc.addPage(Ey[0].boy);
        }
      }
      i++; if (ilerle && i % 10 === 0) await ilerle(i, liste.length);
    }
    return doc.save();
  }
  // 31 Aralık 2026 (Özgür Can): salon künyesi ayrı PDF — kâğıtlarla aynı dosyada olunca yazıcının sırası bozuluyordu. Üst kısım eski kapakla aynı;
  // dizilim tek sütun ve her öğrencinin yanında sınava giriş imzası. Her salon tek sayfa.
  async function kunyeUret(PDFLib, liste, F, A) {
    const { PDFDocument, rgb } = PDFLib, doc = await PDFDocument.create(), SIYAH = rgb(0, 0, 0), BEYAZ = rgb(1, 1, 1), GRI = rgb(0.92, 0.92, 0.92), CIZGI = rgb(0.6, 0.6, 0.6);
    doc.registerFontkit(F.fontkit); const fN = await doc.embedFont(F.normal, { subset: true }), fB = await doc.embedFont(F.kalin, { subset: true });
    const W = 595.28, H = 841.89, x = 15 * MM, gen = W - 2 * x, ALT = 14 * MM, tarihM = `${tarihYaz(A.tarih, true)} · ${A.dersNo}. ders`;
    const sigdir = (t, f, pt, w) => { if (f.widthOfTextAtSize(t, pt) <= w) return t; while (t.length > 2 && f.widthOfTextAtSize(t + '…', pt) > w) t = t.slice(0, -1); return t.trimEnd() + '…'; };
    const kisa = r => String(r.kisa).replace(/^Seçmeli Temel Matematik$/, 'S. Temel Mat.').replace(/^Seçmeli /, 'S. ').replace(/^Sağlık Bilgisi.*/, 'Sağlık') + ' ' + r.sv;
    const SUT = [['', 16], ['Sıra', 11], ['No', 14], ['Adı Soyadı', 0], ['Sınıf', 14], ['Ders', 30], ['İmza', 40]].map(([ad, mm]) => [ad, mm * MM]);   // 31 Aralık 2026: okul numarası sütunu
    SUT[3][1] = gen - SUT.reduce((t, c) => t + c[1], 0);
    const salonSay = {}; liste.forEach(r => { (salonSay[r.salon] = salonSay[r.salon] || []).push(r); });
    for (const [salon, L] of Object.entries(salonSay)) {
      const p = doc.addPage([W, H]), T = (t, xx, yy, pt, f, c) => p.drawText(t, { x: xx, y: yy, size: pt, font: f, color: c || SIYAH });
      const say = {}; L.forEach(r => { const a = `${r.dersAd} · ${r.sv}. sınıf`; say[a] = (say[a] || 0) + 1; }); const nd = Object.keys(say).length;
      // 31 Aralık 2026: her salonun künyesi tek sayfa — sığmazsa önce üst kısım sıkışır, sonra satırlar küçülür
      const sik = 62 + 2.5 + 7.5 * nd + 8 + 19.5 + 6 * L.length + 8 > 285;
      const G = sik ? { bu: 10, bh: 24, s1: 26, y1: 20, s2: 13, y2: 27, s3: 9.5, y3: 32, zy: 40, zh: 5.6, zf: 10, ust: 7, ac: 4.2, bs: 4.8 }
                    : { bu: 15, bh: 47, s1: 40, y1: 36, s2: 16, y2: 48, s3: 11, y3: 57, zy: 72, zh: 7.5, zf: 11.5, ust: 9, ac: 5, bs: 5.5 };
      p.drawRectangle({ x, y: H - (G.bu + G.bh) * MM, width: gen, height: G.bh * MM, color: SIYAH });
      T(`${salon} salonu`, x + 7 * MM, H - G.y1 * MM, G.s1, fB, BEYAZ); T(`${L.length} kâğıt  ·  ${tarihM}`, x + 7 * MM, H - G.y2 * MM, G.s2, fB, BEYAZ);
      T(sigdir(`${(A.gozcu || {})[salon] ? 'Gözcü: ' + A.gozcu[salon] + '  ·  ' : ''}Plan kodu ${A.kod}`, fN, G.s3, gen - 14 * MM), x + 7 * MM, H - G.y3 * MM, G.s3, fN, BEYAZ);
      let y = H - G.zy * MM; T('Bu zarftaki kâğıtlar', x, y, sik ? 11 : 13, fB); y -= 2 * MM;
      for (const [a, n] of Object.entries(say).sort((p_, q) => q[1] - p_[1])) {
        y -= G.zh * MM; p.drawRectangle({ x, y, width: gen, height: G.zh * MM, borderColor: SIYAH, borderWidth: 1 }); T(a, x + 3 * MM, y + G.zh * 0.3 * MM, G.zf, fN);
        const t = `${n} kâğıt`; T(t, x + gen - 3 * MM - fB.widthOfTextAtSize(t, G.zf), y + G.zh * 0.3 * MM, G.zf, fB);
      }
      y -= (G.zh + 0.5) * MM; p.drawRectangle({ x, y, width: gen, height: (G.zh + 0.5) * MM, color: SIYAH }); T('Toplam', x + 3 * MM, y + G.zh * 0.32 * MM, G.zf + 0.5, fB, BEYAZ);
      const tt = `${L.length} kâğıt`; T(tt, x + gen - 3 * MM - fB.widthOfTextAtSize(tt, G.zf + 0.5), y + G.zh * 0.32 * MM, G.zf + 0.5, fB, BEYAZ);
      y -= G.ust * MM; T('Dizilim ve sınava giriş imzası', x, y, sik ? 11 : 13, fB);
      y -= G.ac * MM; T(sigdir('Kâğıtlar sıra numarasına göre dizildi (en üstte en küçük sıra). Öğrenci sınava girdiğini adının yanına imzalar.', fN, 8, gen), x, y, 8, fN);
      y -= G.bs * MM; { let xx = x; for (const [ad, w] of SUT) { T(ad, xx + 1.5 * MM, y + 1.4 * MM, 8, fB); xx += w; } }
      p.drawLine({ start: { x, y }, end: { x: x + gen, y }, thickness: 1.2, color: SIYAH });
      const rh = Math.min(6 * MM, (y - 10 * MM - 8 * MM) / L.length), k = Math.max(0.62, Math.min(1, rh / (6 * MM)));
      L.forEach((r, i) => {
        y -= rh; const iw = SUT[6][1], ix = x + gen - iw;
        if (i % 2 === 0) p.drawRectangle({ x, y, width: gen - iw, height: rh, color: GRI });
        p.drawLine({ start: { x, y }, end: { x: x + gen, y }, thickness: 0.5, color: CIZGI });
        p.drawLine({ start: { x: ix, y }, end: { x: ix, y: y + rh }, thickness: 0.8, color: SIYAH });
        const by = y + rh * 0.3, hc = [[`${r.k}/${r.n}`, fB, 8.6], [String(r.sira), fN, 8.6], [String(r.no || ''), fB, 8.6], [r.adY, fN, 9], [r.sinif, fN, 8.6], [kisa(r), fN, 8.4]];
        let xx = x; hc.forEach(([t, f, pt], j) => { const z = Math.max(6.5, pt * Math.max(k, 0.85)) * (rh < 4.5 * MM ? 0.92 : 1); p.drawText(sigdir(t, f, z, SUT[j][1] - 3 * MM), { x: xx + 1.5 * MM, y: by, size: z, font: f, color: SIYAH }); xx += SUT[j][1]; });
      });
      y -= 6.5 * MM; p.drawText('Sınava giren: ______   ·   Girmeyen: ______   ·   Gözcü öğretmen imzası: ____________________', { x, y, size: 10, font: fN, color: SIYAH });
    }
    return doc.save();
  }
  // Kaynak sayfaları gömer: yalnız CropBox içi (ekranda ve yazıcıda görünen kâğıt) alınır, /Rotate bilgisi saklanır
  async function gom(doc, src) {
    const S = src.getPages(), E = await doc.embedPages(S, S.map(p => { const c = p.getCropBox(); return { left: c.x, bottom: c.y, right: c.x + c.width, top: c.y + c.height }; }));
    return E.map((e, i) => { const r = ((S[i].getRotation().angle % 360) + 360) % 360; e.don = r; e.boy = r === 90 || r === 270 ? [e.height, e.width] : [e.width, e.height]; return e; });
  }
  // Gömülü sayfayı görünen yönüyle, ölçek 1 koyar (döndürülmüş kâğıt dik basılır; incele() de etiketleri bu düzende bulur)
  function koy(doc, e, degrees) {
    const p = doc.addPage(e.boy), w = e.width, h = e.height;
    const o = { 0: { x: 0, y: 0, rotate: degrees(0) }, 90: { x: 0, y: w, rotate: degrees(-90) }, 180: { x: w, y: h, rotate: degrees(180) }, 270: { x: h, y: 0, rotate: degrees(90) } }[e.don || 0];
    p.drawPage(e, o); return p;
  }
  // İsimsiz düz basım: her türden istenen kadar kopya, kâğıda hiçbir şey eklenmez
  async function isimsizUret(PDFLib, K, adetler) {
    const doc = await PDFLib.PDFDocument.create();
    for (const [tur, n] of adetler) {
      if (!n) continue; const src = await PDFLib.PDFDocument.load(K[tur].bayt, { ignoreEncryption: true }), E = await gom(doc, src);
      for (let c = 0; c < n; c++) for (const e of E) koy(doc, e, PDFLib.degrees);
    }
    return doc.save();
  }

  // ------------------------------------------------------------------ Tarayıcı: kütüphaneler, yazı tipi, tuval görselleri
  let pdfjs = null, FONT = null;
  async function kutuphane(taban) {
    const d = kutDeneme > 1 ? '?d=' + kutDeneme : '';   // yeniden denerken adres değişir: tarayıcı asılı kalmış eski indirmeye bağlanmasın
    const betik = (ad, src) => window[ad] ? null : new Promise((ok, red) => { const s = document.createElement('script'); s.src = taban + src + d; s.onload = ok; s.onerror = () => { s.remove(); red(new Error(src)); }; document.head.appendChild(s); });
    await Promise.all([betik('PDFLib', 'soru/pdf-lib.min.js'), betik('fontkit', 'soru/fontkit.umd.min.js')]);
    if (!pdfjs) { pdfjs = await import(taban + 'soru/pdf.min.mjs' + d); pdfjs.GlobalWorkerOptions.workerSrc = taban + 'soru/pdf.worker.min.mjs'; }
    if (!FONT) { const al = async f => new Uint8Array(await (await fetch(taban + f + d)).arrayBuffer());   // yalnız sitenin kendi yazı tipi dosyası indirilir
      const [normal, kalin] = await Promise.all([al('fonts/DejaVuSans-tr.ttf'), al('fonts/DejaVuSans-Bold-tr.ttf')]); FONT = { fontkit: window.fontkit, normal, kalin }; }
  }
  // 29 Aralık 2026 ("Takıldı"): zayıf internette hiçbir istek ekranı sonsuza dek bekletmez. PDF araçları (yaklaşık 1 MB iner) plan listesini bekletmeden arkada iner; kâğıt yüklenirken hazır değilse beklenir.
  let KUT = null, kutDeneme = 0;
  const sinirli = (is, ms) => { let z; return Promise.race([is, new Promise((_, red) => { z = setTimeout(() => red(new Error('süre doldu')), ms); })]).finally(() => clearTimeout(z)); };
  const araclar = taban => KUT || (kutDeneme++, KUT = sinirli(kutuphane(taban), 30000).catch(e => { KUT = null; throw e; }));
  // yap(): supabase sorgusu. ms içinde cevap gelmezse istek bırakılır, kez kadar denenir. Sunucunun kendi hatası (kodu olan) yeniden denenmez.
  async function iste(yap, { ms = 8000, kez = 2, yine } = {}) {
    let son; for (let i = 0; i < kez; i++) { if (i && yine) yine(); const k = new AbortController();
      try { let q = yap(); if (q.abortSignal) q = q.abortSignal(k.signal); const c = await sinirli(Promise.resolve(q), ms); if (c.error) throw c.error; return c.data; } catch (e) { son = e; k.abort(); if (e && e.code && e.name !== 'AbortError') break; } }
    throw son;
  }
  // Bir sayfanın üst ve alt boş kenarı (mm): sayfa küçük çizilir, beyaz olmayan ilk ve son satır bulunur
  async function kenarOlc(page) {
    const v = page.getViewport({ scale: 0.6 }), cv = document.createElement('canvas'); cv.width = Math.ceil(v.width); cv.height = Math.ceil(v.height);
    const c = cv.getContext('2d', { willReadFrequently: true }); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height);
    await page.render({ canvasContext: c, viewport: v }).promise;
    // yalnız ince satırın gireceği genişlikte bakılır: köşedeki optik işaretler ya da kenar süsü satırın dışındaysa engel sayılmaz
    const W = cv.width, sw = Math.min(182 * MM, page.getViewport({ scale: 1 }).width - 20 * MM) * 0.6, x0 = Math.max(0, Math.floor((W - sw) / 2 - 0.6 * MM)), x1 = Math.min(W, Math.ceil((W + sw) / 2 + 0.6 * MM));
    const d = c.getImageData(0, 0, cv.width, cv.height).data, dolu = y => { for (let x = x0; x < x1; x += 2) { const i = (y * W + x) * 4; if (d[i] + d[i + 1] + d[i + 2] < 600) return true; } return false; };
    let u = 0; while (u < cv.height && !dolu(u)) u++; let a = cv.height - 1; while (a > 0 && !dolu(a)) a--;
    const mmPx = 0.6 * MM; cv.width = 0;
    return { ust: u / mmPx, alt: (cv.height - 1 - a) / mmPx };
  }
  async function incele(bayt) {
    const doc = await pdfjs.getDocument({ data: bayt.slice() }).promise, sayfalar = [];
    let metin = '', alanlar = {}, don = false;
    for (let i = 1; i <= doc.numPages; i++) {
      const p = await doc.getPage(i), v = p.getViewport({ scale: 1 }), w = v.width, h = v.height; if (p.rotate) don = true;
      const k = i <= 4 ? await kenarOlc(p) : sayfalar[sayfalar.length - 1];
      sayfalar.push({ w, h, ust: k.ust, alt: k.alt });
      if (i === 1) { const tc = await p.getTextContent(), og = gorunenOgeler(tc.items, v.transform, h); metin = tc.items.map(t => t.str).join(' '); alanlar = etiketBul(og, w, h);
        if (Object.keys(alanlar).length) {   // kutu/çizelge çizgisi için 1. sayfayı bir kez 2 kat çiz (yalnız bu bilgisayarda)
          const v2 = p.getViewport({ scale: 2 }), cv = document.createElement('canvas'); cv.width = Math.ceil(v2.width); cv.height = Math.ceil(v2.height);
          const c = cv.getContext('2d', { willReadFrequently: true }); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height);
          await p.render({ canvasContext: c, viewport: v2 }).promise; const d = c.getImageData(0, 0, cv.width, cv.height).data, CW = cv.width;
          kutuKaydir(alanlar, (x, y) => { const px = Math.round(x * 2), py = Math.round((h - y) * 2); if (px < 0 || py < 0 || px >= CW || py >= cv.height) return false; const i = (py * CW + px) * 4; return d[i] + d[i + 1] + d[i + 2] < 384; });
          cv.width = 0;
        } }
    }
    await doc.loadingTask.destroy(); return { sayfa: sayfalar.length, sayfalar, alanlar, metin, don };
  }
  function indir(bayt, ad) {
    const u = URL.createObjectURL(new Blob([bayt], { type: 'application/pdf' })), a = document.createElement('a');
    a.href = u; a.download = ad; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 120000);
  }

  // ------------------------------------------------------------------ Ekran
  const STIL = `.kbc-gunler{display:flex;flex-wrap:wrap;gap:12px;margin:18px 0 16px}.kbc-gun{min-width:120px;text-align:left;background:var(--kart);border:1px solid var(--cizgi);border-radius:12px;padding:8px 12px;color:var(--yazi)}
.kbc-gun small{display:block;color:var(--soluk);font-size:12px}.kbc-gun b{font-size:16px}.kbc-gun.secili{border-color:var(--neon);background:rgba(34,232,255,.16)}.kbc-gun.secili small{color:var(--neon)}
.kbc-uyari{border:1px solid var(--turuncu);background:rgba(245,158,11,.1);color:var(--turuncu);border-radius:12px;padding:10px 14px;font-weight:700;margin:0 0 12px}
.kbc-oturum{margin:0 0 14px}.kbc-ust{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;align-items:baseline}.kbc-ust b{font-size:17px}.kbc-oturum>.kbc-ust+.soluk{margin:4px 0 8px}
.kbc-sekme{display:flex;gap:8px;margin:10px 0}.kbc-satir{display:flex;align-items:center;gap:12px;padding:10px 0;border-top:1px solid var(--cizgi)}
.kbc-satir .kbc-ad{flex:1;min-width:0}.kbc-satir .kbc-ad b{display:block}.kbc-satir .kbc-ad small{color:var(--soluk)}.kbc-satir .kbc-ad small.tur{color:var(--turuncu)}
.kbc-im{width:22px;height:22px;flex:none;display:inline-flex;color:var(--soluk)}.kbc-im svg{display:block}.kbc-im.tamam{color:var(--yesil)}.kbc-im.uyari{color:var(--turuncu)}.kbc-im.yuklu{color:var(--neon)}
.kbc-bas{display:flex;align-items:center;gap:14px;margin:0 0 4px}.kbc-bas h1{font-size:24px;line-height:1.25}.kbc-bas .soluk{font-size:13px}.kbc-bas .kbc-ok{width:40px;height:40px;flex:none}
.kbc-sol{display:inline-flex;align-items:center;justify-content:center;background:transparent;border:1px solid var(--cizgi);color:var(--soluk);border-radius:11px;padding:8px 14px;font-weight:700;cursor:pointer}.kbc-sol:disabled{opacity:.55;cursor:default}
.kbc-satir .kbc-dug>*{min-width:156px;justify-content:center;text-align:center}.kbc-satir label.ikincil{display:inline-flex;align-items:center;justify-content:center;cursor:pointer}
.kbc-son{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding-top:16px;border-top:1px solid var(--cizgi)}.kbc-son button{min-width:220px;padding:10px 16px}
.kbc-ilerleme{display:flex;flex-wrap:wrap;align-items:center;gap:14px 24px;margin:16px 0 14px;padding:14px 20px}.kbc-ilerleme .kbc-ad{flex:1 1 380px}.kbc-ilerleme .kbc-ad b{font-size:17px}.kbc-ilerleme>button{min-width:236px;padding:12px 16px}.kbc-ilerleme .kbc-ayar{margin:4px 0 0;color:var(--soluk)}
.kbc-salonlar{grid-template-columns:repeat(auto-fill,minmax(220px,1fr))!important;gap:12px!important}.kbc-salon{padding:12px 16px;gap:4px!important}.kbc-salon b{font-size:22px!important}.kbc-sdur{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:38px;margin-top:8px}.kbc-sdur .tam{width:100%}.kbc-zarfli{display:inline-flex;align-items:center;gap:6px;color:var(--yesil)}
.kbc-yesil{background:rgba(47,191,113,.14);color:var(--yesil);border:1px solid var(--yesil);border-radius:11px;padding:7px 18px;font-weight:700}.kbc-ek{display:flex;gap:14px}.kbc-ek button{background:none;border:0;padding:2px 0;color:var(--soluk);font-size:12px;text-decoration:underline;cursor:pointer}
.kbc-sekme.kart{display:flex;flex-wrap:wrap;gap:14px;padding:10px 14px;margin:0 0 16px}.kbc-sekme.kart button{min-width:236px}.kbc-tsar{overflow-x:auto}.kbc-tablo td{padding:10px 8px!important}.kbc-tablo td.kbc-dug{display:table-cell;text-align:right;white-space:nowrap}.kbc-tablo td.kbc-dug>*{min-width:126px;justify-content:center}
.kbc-bas-ad{flex:1;min-width:0}.kbc-isimsiz{flex:none;padding:8px 16px}
.kbc-kt{display:flex;flex-wrap:wrap;gap:16px;margin:16px 0}.kbc-kt-on{flex:1 1 560px;min-width:0;padding:10px}.kbc-tuval{background:#fff;border-radius:10px;overflow:auto;max-height:62vh}.kbc-tuval canvas{display:block;width:100%;height:auto}
.kbc-kt-on .kbc-ayar{margin:10px 4px 2px}.kbc-kt-yan{flex:0 1 260px;align-self:flex-start;display:flex;flex-direction:column;gap:6px;padding:14px 16px}.kbc-kt-yan b{font-size:16px}.kbc-kt-yan .kbc-satir{border:0;padding:6px 0}
.kbc-kt-uyari{display:flex;gap:12px;align-items:flex-start;border-color:var(--turuncu);margin:0 0 16px;padding:14px 18px}.kbc-kt-uyari b{color:var(--turuncu);font-size:15px}
.kbc-kt-son{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin:8px 0 16px}.kbc-kt-son .kbc-dug>*{min-width:180px;padding:10px 16px}
@media (max-width:760px){body.icg #icerik .kbc-cikis{display:none!important}.kbc-tablo td.kbc-dug>*{min-width:0;padding:8px 12px}.kbc-tablo th,.kbc-tablo td{padding:8px 4px!important}.kbc-tablo input[data-iyedek]{width:52px}.kbc-isimsiz{flex:1 1 100%}.kbc-bas{flex-wrap:wrap}.kbc-kt-son .kbc-dug{flex:1 1 100%;flex-wrap:wrap}.kbc-kt-son .kbc-dug>*{flex:1 1 100%;min-width:0}.kbc-kt-yan{flex:1 1 100%}}
.kbc-alt{display:flex;justify-content:flex-end;margin:4px 0 16px}.kbc-alt button{min-width:220px;padding:10px 16px}
@media (max-width:760px){.kbc-satir{flex-wrap:wrap}.kbc-satir .kbc-dug{flex:1 1 100%;padding-left:34px}.kbc-satir .kbc-dug>*{flex:1 1 0;min-width:0}.kbc-son button,.kbc-ilerleme>button,.kbc-alt button,.kbc-sekme.kart button{flex:1 1 100%;min-width:0}.kbc-gun{min-width:96px}.kbc-bas h1{font-size:21px}}
.kbc-dug{display:flex;flex-wrap:wrap;gap:8px;flex:none}.kbc-eks{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:6px;max-height:46vh;overflow:auto;margin:8px 0}.kbc-eks label{display:flex;gap:8px;align-items:center;background:var(--kart);border:1px solid var(--cizgi);border-radius:10px;padding:6px 8px}.kbc-salonlar{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px;margin-top:10px}
.kbc-salon{display:flex;flex-direction:column;gap:6px}.kbc-salon b{font-size:20px}.kbc-salon.basildi{border-color:var(--neon)}.kbc-salon.kzarf{border-color:var(--yesil)}.kbc-salon.degisti{border-color:var(--kirmizi)}
.kbc-salon .durum{font-weight:700;font-size:13px}.kbc-cubuk{height:10px;border-radius:6px;background:var(--koyu);border:1px solid var(--cizgi);overflow:hidden;margin:8px 0}.kbc-cubuk i{display:block;height:100%;background:var(--neon)}
.kbc-ayar{display:flex;flex-wrap:wrap;gap:14px;align-items:center;margin:8px 0}.kbc-ayar input[type=number]{width:70px}
.kbc-kontrol{display:flex;flex-wrap:wrap;gap:14px}.kbc-kontrol canvas{max-width:100%;border-radius:10px;background:#fff}.kbc-yan{flex:1;min-width:220px}
.kbc-ok{width:42px;height:38px;display:inline-flex;align-items:center;justify-content:center;background:var(--kart);border:1px solid var(--cizgi);border-radius:11px;color:#eef5ff;padding:0}
.kbc-tablo{width:100%;border-collapse:collapse}.kbc-tablo td,.kbc-tablo th{padding:8px 6px;border-top:1px solid var(--cizgi);text-align:left}.kbc-tablo th{color:var(--soluk);font-size:12px}.kbc-tablo input{width:64px}
@media (max-width:760px){.kbc-satir:has([data-zkal]){flex-wrap:wrap}.kbc-satir:has([data-zkal]) .kbc-dug{flex:1 1 100%;padding-left:34px}}`;
  const OK = yon => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${{ sol: 'M14.5 6l-6 6 6 6', sag: 'M9.5 6l6 6-6 6', yukari: 'M6 14.5l6-6 6 6', asagi: 'M6 9.5l6 6 6-6' }[yon]}"/></svg>`;
  let YER = null;   // son bakılan gün ve salon ekranı: kilit açılınca ya da bölüme dönünce kalınan yerden sürer
  const BELLEK = {};   // oturum anahtarı → { [tur]: kâğıt }  (yalnız bu sekmenin belleği)
  // 31 Aralık 2026 (Özgür Can: "PDF'ler unutuluyor, tekrar yüklememiz gerekiyor"): yüklenen kâğıtlar bu bilgisayarın tarayıcısında da saklanır; sayfa yenilense
  // ya da tarayıcı kapansa da yüklendiği andan 5 saat sonrasına kadar geri gelir, sonra silinir. Hiçbir yere gönderilmez; yalnız aynı kişi kodla ekranı açınca görünür.
  const DEPO_SURE = 5 * 3600 * 1000, DEPO_IZ = new Map();
  const depoAc = () => new Promise((ok, red) => { try { const q = indexedDB.open('umal-kbcikti', 1); q.onupgradeneeded = () => q.result.createObjectStore('kagit', { keyPath: 'id' }); q.onsuccess = () => ok(q.result); q.onerror = () => red(q.error); } catch (e) { red(e); } });
  const depoIs = async (yaz, f) => { const db = await depoAc(); try { return await new Promise((ok, red) => { const t = db.transaction('kagit', yaz ? 'readwrite' : 'readonly'), st = t.objectStore('kagit'), r = f(st); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => red(t.error); }); } finally { db.close(); } };
  const depoIz = k => [k.ad, k.onay ? 1 : 0, k.dx || 0, k.dy || 0, k.zk || '', k.bayt && k.bayt.length].join('|');
  async function depoOku(kim) {   // bu kişinin 5 saatten yeni kâğıtları belleğe geri gelir (bellekte olan ezilmez); eskiler silinir
    if (!kim || !window.indexedDB) return; const L = await depoIs(false, st => st.getAll()) || [], n = Date.now(), sil = [];
    for (const r of L) { if (!r || n - r.yz >= DEPO_SURE || !(r.k && r.k.bayt)) { sil.push(r && r.id); continue; } if (r.kim !== kim) continue;
      const B = BELLEK[r.a] || (BELLEK[r.a] = {}); if (!B[r.tur]) { B[r.tur] = r.k; r.k.yz = r.yz; } DEPO_IZ.set(r.id, depoIz(B[r.tur])); }
    if (sil.length) await depoIs(true, st => { sil.forEach(id => id && st.delete(id)); });
  }
  let depoZam = null;
  function depoYaz(kim) {   // bellekteki kâğıtlar depoya: yeni ya da değişen yazılır, kaldırılan silinir (art arda çağrılar birleşir)
    if (!kim || !window.indexedDB) return; clearTimeout(depoZam); depoZam = setTimeout(async () => { try {
      const n = Date.now(), var_ = new Set(), yaz = [];
      for (const [a, B] of Object.entries(BELLEK)) for (const [tur, k] of Object.entries(B)) { if (tur[0] === '_' || !k || !k.bayt) continue; const id = `${kim}|${a}|${tur}`; if (!k.yz) k.yz = n; if (n - k.yz >= DEPO_SURE) continue;
        var_.add(id); const iz = depoIz(k); if (DEPO_IZ.get(id) !== iz) yaz.push({ id, kim, a, tur, yz: k.yz, k, iz }); }
      const sil = [...DEPO_IZ.keys()].filter(id => id.startsWith(kim + '|') && !var_.has(id));
      if (!yaz.length && !sil.length) return;
      await depoIs(true, st => { yaz.forEach(r => st.put({ id: r.id, kim: r.kim, a: r.a, tur: r.tur, yz: r.yz, k: r.k })); sil.forEach(id => st.delete(id)); });
      yaz.forEach(r => DEPO_IZ.set(r.id, r.iz)); sil.forEach(id => DEPO_IZ.delete(id));
    } catch (e) { console.warn('kbcikti depo:', e && e.message); } }, 600);
  }

  // 29 Aralık 2026 (Ahmet: "Kelebek ekranı geç açılıyor"): kod ekranı dururken plan listesi, açılacak günün planı ve başkanların kâğıt listesi hazırlanır; kod kabul edilince beklenmez.
  // Kâğıtların kendisi (umal_zk_ac) burada istenmez, onlar yalnız kodla açılır. Bir dakikadan eskiyse ya da gelmediyse her şey yeniden istenir.
  const LISTE = sb => sb.from('umal_ayarlar').select('anahtar').like('anahtar', 'kelebek_%'), PLANLAR = (sb, keys) => sb.from('umal_ayarlar').select('anahtar,deger').in('anahtar', keys), ZKLER = (sb, g) => sb.rpc('umal_zk_hazir', { p_tarih: g });
  const ayikla = L => L.map(a => { const m = /^kelebek_(\d{4}-\d{2}-\d{2})_(\d+)$/.exec(a); return m ? { anahtar: a, tarih: m[1], ders: +m[2] } : null; }).filter(Boolean)
    .sort((a, b) => (a.tarih + String(a.ders).padStart(2, '0')).localeCompare(b.tarih + String(b.ders).padStart(2, '0')));
  const gunSec = (gunler, bugun) => YER && gunler.includes(YER.gun) ? YER.gun : gunler.find(g => g >= bugun) || gunler[gunler.length - 1];
  const gunAnahtar = (O, gun) => { const L = O.filter(o => o.tarih === gun); return L.map(o => o.anahtar).concat(L.map(o => `kbcikti_${o.tarih}_${o.ders}`)); };
  let ON = null;
  const alHazir = (p, yavas) => p.catch(e => { if (e && e.code) throw e; if (yavas) yavas(); return null; });   // asılan hazırlık yeniden istenir, sunucunun kendi hatası istenmez
  function hazirla(X) {
    if (ON && ON.kim === X.eposta && Date.now() - ON.z < 60000) return;   // tazesi duruyor
    const { sb } = X, on = ON = { z: Date.now(), kim: X.eposta, gun: '' };
    on.liste = iste(() => LISTE(sb), { kez: 1 }).then(d => (d || []).map(r => r.anahtar));
    const g = on.liste.then(L => { const O = ayikla(L); on.gun = gunSec([...new Set(O.map(o => o.tarih))], X.bugunISO()) || ''; if (!on.gun) throw new Error('gün yok'); return O; });
    on.plan = g.then(O => iste(() => PLANLAR(sb, gunAnahtar(O, on.gun)), { kez: 1 })); on.zk = g.then(() => X.sinavKagidi ? iste(() => ZKLER(sb, on.gun), { kez: 1 }) : null);
    for (const p of [on.liste, g, on.plan, on.zk]) p.catch(() => {});
  }

  async function ac(X) {
    let on = ON && ON.kim === X.eposta && Date.now() - ON.z < 60000 ? ON : null; ON = null;
    const { sb, esc, uyar, onayla, kutu, baslik, seviye, sinifSira } = X, taban = new URL('.', location.href).href;
    if (!document.getElementById('kbcStil')) { const st = document.createElement('style'); st.id = 'kbcStil'; st.textContent = STIL; document.head.appendChild(st); }
    kutu.innerHTML = '<h1>Kelebek sınav çıktıları</h1><div class="soluk">Yükleniyor…</div>';
    let anahtarlar = [];
    const bekliyor = () => { const b = kutu.querySelector('.soluk'); if (b && b.textContent === 'Yükleniyor…') b.textContent = 'Bağlantı yavaş, yeniden deneniyor…'; };
    const olmadi = (e, yeniden) => { const z = !(e && e.code); kontrolde = null; kutu.innerHTML = `<h1>Kelebek sınav çıktıları</h1><div class="kart"><b>${z ? 'Bağlantı zayıf' : 'Sınav planları okunamadı'}</b><div class="soluk" style="margin-top:6px">${z ? 'Sınav planları alınamadı. İnterneti kontrol edip yeniden deneyin.' : 'Biraz sonra yeniden deneyin.'}</div><button class="birincil" style="margin-top:14px" data-yeniden>Yeniden dene</button></div>`;
      kutu.querySelector('[data-yeniden]').onclick = v => { v.stopPropagation(); kutu.innerHTML = '<h1>Kelebek sınav çıktıları</h1><div class="soluk">Yükleniyor…</div>'; yeniden(); }; };
    let kontrolde = null; const ben = X._sira = (X._sira || 0) + 1;
    try { anahtarlar = on && await alHazir(on.liste, bekliyor) || ((await iste(() => LISTE(sb), { yine: bekliyor, kez: on ? 1 : 2 })) || []).map(r => r.anahtar); }
    catch (e) { console.warn('kbcikti plan listesi:', e && e.message); if (X.bolum() === 'kbcikti' && ben === X._sira) olmadi(e, () => ac(X)); return; }
    if (X.bolum() !== 'kbcikti' || ben !== X._sira) return;
    const oturumlar = ayikla(anahtarlar);
    try { await Promise.race([depoOku(X.eposta), new Promise(ok => setTimeout(ok, 3000))]); } catch (e) { console.warn('kbcikti depo:', e && e.message); }   // 31 Aralık 2026: saklanan kâğıtlar
    const gunler = [...new Set(oturumlar.map(o => o.tarih))];
    if (!gunler.length) { kutu.innerHTML = '<h1>Kelebek sınav çıktıları</h1><div class="kart soluk">Henüz kayıtlı Kelebek planı yok. Planlar Kelebek Sistemi ekranında hazırlanınca günler burada görünür.</div>'; return; }
    const bugun = X.bugunISO();
    let gun = gunSec(gunler, bugun), tekNo = '', kip = 'adli', aktif = null, yedek = 0, cift = Object.values(BELLEK).some(B => Object.entries(B).some(([t, k]) => t[0] !== '_' && k && k.sayfa % 2)), PLAN = {}, DURUM = {}, mesgul = false; X.mesgulMu = () => mesgul;   // basım hazırlanırken ekran kilitlenmez
    if (YER && gunler.includes(YER.gun)) ({ gun, kip, aktif } = YER);
    const SK = X.sinavKagidi || null; let ZK = null, zkHal = '';   // 29 Aralık 2026: zümre başkanının yüklediği şifreli kâğıtlar (SQL kurulu değilse ZK boş kalır, ekran eskisi gibi)
    const dersAd = r => baslik(r.ders), kisaAd = d => X.kisaDers ? X.kisaDers(baslik(d)) : baslik(d);
    async function gunYukle() {
      const keys = gunAnahtar(oturumlar, gun), h = on && on.gun === gun ? on : null; on = null;   // hazır olan yalnız ilk açılışta kullanılır
      const g = gun, zk = zkYukle(h), data = h && await alHazir(h.plan, bekliyor) || await iste(() => PLANLAR(sb, keys), { yine: bekliyor, kez: h ? 1 : 2 });
      if (g !== gun) return; PLAN = {}; DURUM = {};   // eldeki plan ancak yenisi gelince değişir
      for (const r of data || []) { let v = null; try { v = JSON.parse(r.deger); } catch (e) {} if (!v) continue; if (r.anahtar.startsWith('kelebek_')) PLAN[r.anahtar] = v; else DURUM[r.anahtar.replace('kbcikti_', 'kelebek_')] = v; }
      let gec = false; await Promise.race([zk, new Promise(ok => setTimeout(() => { gec = true; ok(); }, 1500))]);   // başkanların kâğıtları gecikirse planlar onları beklemez, gelince eklenir
      if (gec && zkHal === 'bekle') zk.then(() => { if (g === gun && ben === X._sira && !mesgul) ciz(); });
    }
    async function zkYukle(h) {
      const g = gun; ZK = null; zkHal = ''; if (!SK) return; zkHal = 'bekle';
      try { const data = h && await alHazir(h.zk) || await iste(() => ZKLER(sb, g), { kez: h ? 1 : 2 }); if (g !== gun) return; zkHal = ''; if (data && data.ok && data.yol === 2) ZK = data; } catch (e) { if (g === gun) zkHal = e && e.code ? '' : 'yok'; }
    }
    const zkBul = (a, tur) => ZK && (ZK.kagitlar || []).find(k => k.anahtar === a && k.tur === tur) || null;
    async function zkAl(a, tur) {   // şifreli kâğıdı indir, burada aç; sonrası elle yüklenen kâğıtla aynı (ilk kâğıt onayı dahil)
      if (mesgul || !ZK) return;
      mesgul = true; const il = kutu.querySelector('#kbcIlerle'); if (il) il.innerHTML = '<div class="kart soluk">Kâğıt alınıyor…</div>';
      try {
        const data = await iste(() => sb.rpc('umal_zk_ac', Object.assign({ p_anahtar: a, p_tur: tur }, X.oturum && X.oturum() ? { p_oturum: X.oturum() } : {})), { ms: 90000, kez: 1 });
        if (data && data.neden === 'kapi' && X.kilitle) { mesgul = false; ciz(); X.kilitle(); return; }
        if (!data || !data.ok) { uyar((data && data.hata) || 'Kâğıt alınamadı.'); await zkYukle(); ciz(); return; }
        let bayt; try { bayt = await SK.coz(a, tur, data); } catch (e) { uyar('Kâğıt açılamadı. Zümre başkanından yeniden yüklemesini isteyin ya da PDF\'i bilgisayardan yükleyin.'); ciz(); return; }
        const once = bellek(a)[tur]; await yukle(a, tur, { name: data.dosya, arrayBuffer: async () => bayt.buffer });
        const k = bellek(a)[tur]; if (k && k !== once) { k.zk = data.surum; ciz(); }
      } catch (e) { console.warn('kbcikti zk:', e); uyar('Kâğıt alınamadı. İnterneti kontrol edip yeniden deneyin.'); ciz(); }
      finally { mesgul = false; }
    }
    // Basımdan hemen önce: başkanın kâğıdı bu arada değişmiş mi? Değişmediyse sunucuda kilitlenir, değiştiyse eski kâğıt basılmaz
    async function zkKilit(a, turler_) {
      const B = bellek(a), L = turler_.filter(t => B[t] && B[t].zk); if (!L.length) return true;
      let data = null, error = null; try { data = await iste(() => sb.rpc('umal_zk_kilit', { p_anahtar: a, p_surumler: Object.fromEntries(L.map(t => [t, B[t].zk])) })); } catch (e) { error = e; }
      if (error || !data) return onayla('İnternet yok: zümre başkanının kâğıdı değiştirip değiştirmediği denetlenemedi. Elinizdeki kâğıtla yine de basılsın mı?');
      if (data.ok) return true;
      if (data.neden === 'degisti') { for (const t of data.turler) delete B[t]; await zkYukle(); ciz(); uyar(`Zümre başkanı kâğıdı değiştirmiş: ${data.turler.map(t => baslik(t.split('|')[0]) + ' ' + t.split('|')[1] + '. sınıf').join(', ')}. Eski kâğıt basılmadı; yenisini alıp ilk kâğıdı yeniden kontrol edin.`); return false; }
      uyar(data.hata || 'Basım denetlenemedi.'); return false;
    }
    const turlar = p => { const say = {}; for (const L of Object.values(p.salonlar || {})) for (const r of L) { const t = r.ders + '|' + seviye(r.sinif); (say[t] = say[t] || { tur: t, ders: r.ders, sv: seviye(r.sinif), n: 0 }).n++; } return Object.values(say).sort((a, b) => a.sv.localeCompare(b.sv, 'tr', { numeric: true }) || a.ders.localeCompare(b.ders, 'tr')); };
    const bellek = a => BELLEK[a] || (BELLEK[a] = {});
    const hazir = (a, p) => turlar(p).every(t => bellek(a)[t.tur] && bellek(a)[t.tur].onay && !bellek(a)[t.tur].bos);   // hiçbir bilgi yazılamayacak kâğıtla adlı basım yok
    const durumYaz = async (a, salon, alan, kok) => {   // sunucuya yalnız durum: kim, ne zaman, hangi plan imzasıyla (soru yok)
      const anah = a.replace('kelebek_', 'kbcikti_'), data = await iste(() => sb.from('umal_ayarlar').select('deger').eq('anahtar', anah).maybeSingle());   // okunamadıysa yazma: öteki salonların durumu silinmesin
      let v = {}; try { v = data && data.deger ? JSON.parse(data.deger) : {}; } catch (e) {}
      v.salonlar = v.salonlar || {};
      if (salon) { const s = v.salonlar[salon] = Object.assign(v.salonlar[salon] || {}, alan(v.salonlar[salon] || {})); if (s.zarf === null) delete s.zarf; }
      if (kok) kok(v);
      await iste(() => sb.from('umal_ayarlar').upsert({ anahtar: anah, deger: JSON.stringify(v) }, { onConflict: 'anahtar' }));
      DURUM[a] = v;
    };
    const zilYaz = o => { const z = X.zil ? X.zil(o.tarih, o.ders) : ''; return `${o.ders}. ders${z ? ' · ' + z : ''}`; };

    // 29 Aralık 2026 (Ahmet: "Videodaki gibi yap"): ekran müdür videosundaki tasarıma göre. Yükleme ekranı → "Yükleme bitti" → salon salon basım ekranı.
    const IM = { tamam: '<path d="M7.5 12.4l3 3 6-6.6"/>', uyari: '<path d="M12 7.2v6"/><path d="M12 16.6v.2"/>', yuklu: '', bos: '' };
    const imge = d => `<span class="kbc-im ${d}"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/>${IM[d] || ''}</svg></span>`;
    const kisaTarih = t => tarihYaz(t, true).replace(/ \d{4}/, '');
    const sayfaSay = (a, p, s) => { const B = bellek(a), es = x => x + (cift && x % 2 ? 1 : 0), T = new Set(); let n = 0;   // 31 Aralık 2026: künye ayrı dosyada; sayfa sayısına girmez
      for (const r of p.salonlar[s]) { const t = r.ders + '|' + seviye(r.sinif), k = B[t]; if (!k) return null; n += es(k.sayfa); T.add(t); }
      if (yedek > 0) for (const t of T) n += yedek * es(B[t].sayfa); return n; };

    function ciz() {
      YER = { gun, kip, aktif }; depoYaz(X.eposta);   // 31 Aralık 2026: kâğıtlar 5 saat saklanır
      if (X.bolum() !== 'kbcikti' || kontrolde) return;   // ilk kâğıt kontrolü sayfası açıkken ekran yeniden çizilmez
      const L = oturumlar.filter(o => o.tarih === gun);
      if (aktif && !L.some(o => o.anahtar === aktif && PLAN[o.anahtar] && hazir(o.anahtar, PLAN[o.anahtar]))) aktif = null;   // kâğıt değişti ya da gün değişti: yükleme ekranına dön
      const bas_ = (alt, geri, sag) => `<div class="kbc-bas">${geri ? `<button class="kbc-ok" data-geri data-ustgeri aria-label="Geri">${OK('sol')}</button>` : `<button class="kbc-ok kbc-cikis" data-cikis aria-label="Geri">${OK('sol')}</button>`}<div class="kbc-bas-ad"><h1>Kelebek sınav çıktıları</h1><div class="soluk">${alt}</div></div>${sag || ''}</div>`;
      const sekme = `<div class="kart kbc-sekme"><button class="${kip === 'adli' ? 'birincil' : 'ikincil'}" data-kip="adli">Atlas ile adlı basım</button><button class="${kip === 'isimsiz' ? 'birincil' : 'ikincil'}" data-kip="isimsiz">İsimsiz düz basım</button></div>`;
      // ---------------- salon salon basım ekranı
      if (aktif && kip === 'adli') {
        const o = L.find(x => x.anahtar === aktif), p = PLAN[aktif], T = turlar(p), salonlar = Object.keys(p.salonlar).sort(sinifSira);
        const D = (DURUM[aktif] || {}).salonlar || {}, basilan = salonlar.filter(s => D[s] && D[s].basim).length, zarf = salonlar.filter(s => D[s] && D[s].zarf).length;
        const kart = s => { const d = D[s] || {}, n = p.salonlar[s].length, deg = d.basim && d.imza !== salonImza(p.salonlar[s]), sy = sayfaSay(aktif, p, s);
          const cls = deg ? 'degisti' : d.zarf ? 'kzarf' : d.basim ? 'basildi' : '';
          const alt = deg ? `<div class="kbc-sdur"><span class="durum" style="color:var(--kirmizi)">Basımdan sonra plan değişti</span><button class="birincil" data-bas="${esc(aktif)}|${esc(s)}">Yeniden bas</button></div>`
            : d.zarf ? `<div class="kbc-sdur"><span class="durum kbc-zarfli">${imge('tamam')}Zarflandı</span></div><div class="kbc-ek"><button data-zarfac="${esc(aktif)}|${esc(s)}">İşareti kaldır</button></div>`
            : d.basim ? `<div class="kbc-sdur"><span class="durum" style="color:var(--neon)">Basıldı</span><button class="kbc-yesil" data-zarf="${esc(aktif)}|${esc(s)}">Zarflandı</button></div><div class="kbc-ek"><button data-bas="${esc(aktif)}|${esc(s)}">Yeniden bas</button><button data-eksik="${esc(aktif)}|${esc(s)}">Eksik var</button></div>`
            : `<div class="kbc-sdur"><button class="ikincil tam" data-bas="${esc(aktif)}|${esc(s)}">Bu salonu bas</button></div>`;
          return `<div class="kart kbc-salon ${cls}"><b>${esc(s)}</b><span class="soluk kucuk">${n} kâğıt${sy ? ` · ${sy} sayfa` : ''}</span>${alt}<div class="kbc-ek"><button data-kunye="${esc(aktif)}|${esc(s)}">Künye ve imza listesi</button></div></div>`; };
        kutu.innerHTML = bas_(`${esc(kisaTarih(o.tarih))} · ${o.ders}. ders · plan kodu ${esc(X.kbKod(p))} · ${T.length} kâğıt yüklendi`, true)
          + `<div class="kart kbc-ilerleme"><div class="kbc-ad"><b>${salonlar.length} salonun ${basilan} tanesi basıldı, ${zarf} tanesi zarflandı</b><div class="kbc-cubuk"><i style="width:${Math.round(100 * basilan / salonlar.length)}%"></i></div>
            <div class="kbc-ayar kucuk"><label>Salon başına yedek <input type="number" min="0" max="5" value="${yedek}" data-yedek></label><label><input type="checkbox" data-cift ${cift ? 'checked' : ''}> Arkalı önlü: her öğrenci yeni kâğıttan başlasın</label></div></div>
            <button class="birincil" data-tum="${esc(aktif)}">Tümünü tek dosyada bas</button><button class="ikincil" data-kunyetum="${esc(aktif)}">Bütün salon künyeleri (ayrı dosya)</button></div>
          <div id="kbcIlerle"></div><div class="kbc-salonlar">${salonlar.map(kart).join('')}</div>
          <div class="soluk kucuk" style="margin-top:12px">${zarf === salonlar.length ? (X.rol === 'baski' ? 'Bütün salonlar zarflandı. Oturumun yerleşim kilidini idare Kelebek Sistemi\'nden koyar; idareye haber verin.' : 'Bütün salonlar zarflandı. Oturumun yerleşimini Kelebek Sistemi ekranındaki "Zarflandı" kilidiyle kilitleyin. <button class="ikincil" data-kelebek>Kelebek Sistemi\'ni aç</button>')
            : 'Zarflanan salonun yerleşimi Kelebek Sistemi\'ndeki "Zarflandı" kilidiyle kilitlenir; kilidi yalnız idare koyar ve açar.'}</div>`;
        return;
      }
      const gunH = gunler.map(g => { const d = new Date(g + 'T12:00:00'); return `<button class="kbc-gun ${g === gun ? 'secili' : ''}" data-gun="${g}"><small>${KISA_GUN[d.getDay()]}</small><b>${d.getDate()} ${AYLAR[d.getMonth()].slice(0, 3)}</b></button>`; }).join('');
      const kalan = L.map(o => { const p = PLAN[o.anahtar]; return p && p.salonlar ? { o, n: turlar(p).filter(t => !(bellek(o.anahtar)[t.tur] && bellek(o.anahtar)[t.tur].onay)).length } : null; }).filter(Boolean);
      const otH = L.map(o => {
        const p = PLAN[o.anahtar]; if (!p || !p.salonlar) return `<div class="kart kbc-oturum soluk">${esc(kisaTarih(o.tarih))} · ${o.ders}. ders: plan okunamadı.</div>`;
        const T = turlar(p), B = bellek(o.anahtar), yuklu = T.filter(t => B[t.tur]).length, ogr = T.reduce((s, t) => s + t.n, 0), salonlar = Object.keys(p.salonlar).sort(sinifSira);
        const degis = (t, ad) => `<label class="kbc-sol">${ad || 'Değiştir'}<input type="file" accept="application/pdf,.pdf" data-yukle="${esc(o.anahtar)}|${esc(t.tur)}" hidden></label>`;
        const satir = t => { const k = B[t.tur], ad = `${baslik(t.ders)} · ${t.sv}. sınıf`;
          const z = zkBul(o.anahtar, t.tur), zk = z && z.kagit;   // zümre başkanının yüklediği kâğıt
          const zkDug = zk && !(k && k.zk === zk.surum) ? `<button class="${k && !k.zk ? 'ikincil' : 'birincil'}" data-zkal="${esc(o.anahtar)}|${esc(t.tur)}">${k && k.zk ? 'Yenisini al' : 'Kâğıdı al'}</button>` : '';
          let im = 'bos', alt = `${t.n} kâğıt${zk ? ` · ${zk.ad} yükledi, ${SK.zamanYaz(zk.zaman)} · ${zk.sayfa}\u00a0sayfa` : z && z.hesap ? ` · ${z.baskan} henüz yüklemedi` : ''}`, dug = zkDug + `<label class="ikincil">PDF yükle<input type="file" accept="application/pdf,.pdf" data-yukle="${esc(o.anahtar)}|${esc(t.tur)}" hidden></label>`;
          if (k) {
            const notlar = [`${k.sayfa} sayfa${k.sayfa % 2 ? (cift ? ' · arkalı önlüde 1 boş sayfa eklenir (tek tarafa basılacaksa basım ekranındaki "Arkalı önlü" kutusunu kaldırın)' : ' · arkalı önlü basılacaksa basım ekranındaki "Arkalı önlü" kutusunu işaretleyin') : ''}`];   // videodaki gibi: tek sayıda sayfa uyarısı
            if (k.zk) notlar.push(zk && zk.surum !== k.zk ? `${zk.ad} kâğıdı değiştirdi, yenisini alın` : `${zk ? zk.ad : 'zümre başkanı'} yükledi`);
            if (k.uyari) notlar.push(k.uyari);
            if (k.sigmaz) notlar.push(`${k.sigmaz} öğrencinin bilgisi kâğıttaki yerine sığmıyor; bu öğrencilerde bilgiler yalnız ince satıra yazılacak`);
            if (!k.alanlar.ad) notlar.push('ad yeri bulunamadı, bilgiler yalnız ince satıra yazılacak');
            else if (!k.alanlar.sinifno && !(k.alanlar.sinif && k.alanlar.no)) notlar.push(`${!k.alanlar.sinif && !k.alanlar.no ? 'sınıf ve numara' : !k.alanlar.sinif ? 'sınıf' : 'numara'} yeri bulunamadı; bunlar ince satıra yazılacak`);
            if (k.bos) notlar.push('bu kâğıda ne isim yerine ne kenara bilgi yazılabiliyor; adlı basım yapılamaz, isimsiz basımı kullanın');
            else if (k.yerYok) notlar.push('ince satır için kenarda boş yer yok; salon ve sıra kâğıda yazılmayacak, 2. sayfadan sonrasında ad olmayacak');
            else if (k.sayfalar[0].ust < SERIT_GEREK && k.sayfalar[0].alt < SERIT_GEREK) notlar.push(`1. sayfanın kenarında boş yer yok; salon ve sıra 1. sayfaya yazılmayacak${k.sayfa > 1 ? ', 2. sayfadan itibaren yazılacak' : ''}`);
            im = (k.uyari || k.sigmaz || k.yerYok || !k.alanlar.ad || (k.sayfalar[0].ust < SERIT_GEREK && k.sayfalar[0].alt < SERIT_GEREK)) ? 'uyari' : k.onay ? 'tamam' : 'yuklu';
            alt = `${t.n} kâğıt · ${notlar.join(' · ')}`;
            dug = `${k.zk ? zkDug : ''}<button class="${k.onay ? 'kbc-sol' : 'birincil'}" data-kontrol="${esc(o.anahtar)}|${esc(t.tur)}">${k.onay ? 'Önizle' : 'İlk kâğıdı kontrol et'}</button>${degis(t)}`;
          }
          return `<div class="kbc-satir">${imge(im)}<div class="kbc-ad"><b>${esc(ad)}</b><small class="${k && (k.uyari || k.yerYok) ? 'tur' : ''}">${esc(alt)}</small></div><div class="kbc-dug">${dug}</div></div>`; };
        if (kip === 'isimsiz') {
          return `<div class="kart kbc-oturum"><div class="kbc-ust"><b>${esc(kisaTarih(o.tarih))} · ${esc(zilYaz(o))} · kopya sayıları Kelebek planından</b></div>
            <div class="kbc-tsar"><table class="kbc-tablo"><tr><th>Kâğıt</th><th>Öğrenci</th><th>Yedek</th><th>Toplam kopya</th><th></th></tr>${T.map(t => { const k = B[t.tur], y = (B._yedek || {})[t.tur] ?? Math.max(3, Math.round(t.n * 0.03));
              return `<tr><td><b>${esc(baslik(t.ders))} · ${t.sv}. sınıf</b></td><td>${t.n}</td><td><input type="number" min="0" max="99" value="${y}" data-iyedek="${esc(o.anahtar)}|${esc(t.tur)}"></td><td><b class="neon">${t.n + y}</b></td><td class="kbc-dug">${k ? `<button class="kbc-sol" data-ibas="${esc(o.anahtar)}|${esc(t.tur)}">Bas</button>` : degis(t, 'PDF yükle')}</td></tr>`; }).join('')}</table></div>
            <div class="soluk kucuk" style="margin-top:14px">Atlas kâğıda hiçbir şey eklemez. Salonlara dağıtım çizelgesi (hangi salona hangi kâğıttan kaç tane) Kelebek Sistemi'ndeki kâğıt dağıtım çizelgesinden alınır.</div></div>
            <div class="kbc-alt"><button class="ikincil" data-itum="${esc(o.anahtar)}" ${yuklu ? '' : 'disabled'}>Hepsini isimsiz bas</button></div>`;
        }
        const h = hazir(o.anahtar, p), digerKalan = kalan.filter(x => x.o.anahtar !== o.anahtar && x.n).map(x => `${x.o.ders}. ders için ${x.n} kâğıt daha var`).join(', ');
        return `<div class="kart kbc-oturum"><div class="kbc-ust"><b>${esc(kisaTarih(o.tarih))} · ${esc(zilYaz(o))} · ${ogr} öğrenci · ${salonlar.length} salon</b></div>
          <div class="soluk kucuk">${T.length} soru kâğıdı gerekli · ${yuklu} tanesi yüklendi${p.yayin ? '' : ' · <span style="color:var(--turuncu)">plan tahtalara yayınlanmadı</span>'}</div>${T.map(satir).join('')}
          <div class="kbc-son"><span class="soluk kucuk">${h ? 'Bütün kâğıtlar yüklendi ve onaylandı; salonların basımına geçebilirsiniz.' : 'Bütün kâğıtlar yüklenip ilk kâğıtları onaylanınca açılır.'}${digerKalan ? ' ' + esc(digerKalan) + '.' : ''}</span>
          <button class="${h ? 'birincil' : 'kbc-sol'}" data-bitti="${esc(o.anahtar)}" ${h ? '' : 'disabled'}>Yükleme bitti</button></div></div>`;
      }).join('');
      kutu.innerHTML = bas_(kip === 'adli' ? 'Günü seçin; Atlas o günün Kelebek planına göre hangi soru kâğıtlarının gerektiğini listeler' : 'İsimsiz basım: Atlas yalnız kaç kopya gerektiğini söyler, kâğıda hiçbir şey eklemez', false,
        kip === 'adli' ? '<button class="kbc-sol kbc-isimsiz" data-kip="isimsiz">İsimsiz düz basım</button>' : '')
        + `<div class="kbc-gunler">${gunH}</div>
        ${ZK && (ZK.kagitlar || []).some(k => k.kagit) ? '<div class="kbc-uyari">Buradan yüklenen PDF bu bilgisayardan çıkmaz. Zümre başkanlarının yükledikleri sınav günü saat 17.00\'de silinir.</div>'
          : '<div class="kbc-uyari">Sorular bu bilgisayardan çıkmaz: yüklenen PDF sunucuya gönderilmez, internete çıkmaz, sayfa kapanınca silinir.</div>'}
        ${zkHal === 'bekle' ? '<div class="kbc-uyari">Zümre başkanlarının yüklediği kâğıtlar alınıyor…</div>' : zkHal === 'yok' ? '<div class="kbc-uyari">Bağlantı zayıf: zümre başkanlarının yüklediği kâğıtlar alınamadı. <button class="ikincil" style="margin-left:8px" data-zkyeni>Yeniden dene</button></div>' : ''}
        ${kip === 'isimsiz' ? sekme : ''}<div id="kbcIlerle"></div>${otH}
        ${kip === 'adli' ? `<div class="kart kbc-oturum"><b>Tek öğrenci kâğıdı</b><div class="soluk kucuk">Kâğıdı olmayan ya da kaybolan öğrencinin numarasını yazın; Atlas o günkü dersini, salonunu ve sırasını bulup yalnız onun kâğıdını basar.</div>
          <div class="kbc-ayar"><input id="kbcTekNo" inputmode="numeric" placeholder="Okul numarası" style="width:160px" value="${esc(tekNo)}"><button class="ikincil" data-tekbul>Bul</button></div><div id="kbcTekSonuc"></div></div>` : ''}`;
    }
    async function yukle(a, tur, dosya) {
      if (!dosya) return; const ilk = kutu.querySelector('#kbcIlerle'); if (ilk) ilk.innerHTML = '<div class="kart soluk">Kâğıt okunuyor…</div>';
      try {
        const bayt = new Uint8Array(await dosya.arrayBuffer());   // dosya yalnız bellekte; hiçbir yere gönderilmez
        if (String.fromCharCode(...bayt.slice(0, 5)) !== '%PDF-') { uyar('Bu dosya PDF değil.'); ciz(); return; }
        if (ilk && !(window.PDFLib && FONT)) ilk.innerHTML = '<div class="kart soluk">PDF araçları indiriliyor…</div>';
        try { await araclar(taban).catch(() => araclar(taban)); } catch (e) { console.warn('kbcikti araç:', e && e.message); uyar('Bağlantı zayıf: PDF araçları indirilemedi. İnterneti kontrol edip kâğıdı yeniden yükleyin.'); ciz(); return; }
        const r = await incele(bayt), [ders, sv] = tur.split('|');
        if ((await window.PDFLib.PDFDocument.load(bayt, { ignoreEncryption: true })).isEncrypted) { uyar('Bu PDF şifreli (düzenleme kilitli). Atlas kilitli dosyaya bilgi yazamaz; kilitsiz hâlini yükleyin.'); ciz(); return; }
        const yerYok = !r.sayfalar.some(s => s.ust >= SERIT_GEREK || s.alt >= SERIT_GEREK);
        bellek(a)[tur] = { yz: Date.now(), bayt, ad: dosya.name, sayfa: r.sayfa, sayfalar: r.sayfalar, alanlar: r.alanlar, uyari: !r.metin.trim() ? 'Kâğıtta okunabilir yazı yok (taranmış olabilir); başlığı önizlemede gözle kontrol edin.' : r.don ? 'Sayfa döndürülmüş kaydedilmiş; dik basılacak, önizlemede kontrol edin.' : baslikKontrol(r.metin, ders, sv), yerYok, bos: yerYok && !r.alanlar.ad, onay: false, dx: 0, dy: 0 };
        if (r.sayfa % 2) cift = true;   // 31 Aralık 2026 (Özgür Can): tek sayıda sayfalı kâğıtta arkalı önlü kendiliğinden işaretlenir; bir sonraki öğrenci boş arka yüze basılmasın (tek tarafa basılacaksa kutu kaldırılır)
        await sigmazSay(a, tur);
      } catch (e) { console.warn('kbcikti oku:', e); uyar(e && e.name === 'PasswordException' ? 'Bu PDF parolalı. Parolasız hâlini yükleyin.' : 'PDF okunamadı. Dosyanın bozuk ya da şifreli olmadığını kontrol edin.'); }
      ciz();
    }
    async function sigmazSay(a, tur) {   // 29 Aralık 2026: pdfUret'teki sığma kuralının aynısı; uyarı için
      const k = bellek(a)[tur], al = (k && k.alanlar) || {}, p = PLAN[a]; if (!k || !al.ad || !p) return;
      try {
        const d = await window.PDFLib.PDFDocument.create(); d.registerFontkit(FONT.fontkit); const fB = await d.embedFont(FONT.kalin, { subset: true });
        const sigar = (v, f) => { let pt = Math.min(11, Math.max(8, f.fs * 1.05)); while (pt > 5.5 && fB.widthOfTextAtSize(v, pt) > f.maxX - f.x) pt -= 0.25; return fB.widthOfTextAtSize(v, pt) <= f.maxX - f.x + 1; };
        k.sigmaz = Object.values(p.salonlar).flat().filter(r => r.ders + '|' + seviye(r.sinif) === tur).filter(r => { const adY = baslik(r.ad), adP = adY.split(' ');
          const L = al.soyad ? [['ad', adP.slice(0, -1).join(' ') || adY], ['soyad', adP.length > 1 ? adP[adP.length - 1] : ''], ['sinif', r.sinif], ['no', String(r.no)], ['sinifno', `${r.sinif} / ${r.no}`]] : [['ad', adY], ['sinif', r.sinif], ['no', String(r.no)], ['sinifno', `${r.sinif} / ${r.no}`]];
          return L.some(([kk, v]) => al[kk] && v && !sigar(v, al[kk])); }).length;
      } catch (e) { k.sigmaz = 0; }
    }
    const ornekOgr = (p, tur) => { for (const s of Object.keys(p.salonlar).sort(sinifSira)) { const r = p.salonlar[s].slice().sort((x, y) => x.sira - y.sira).find(x => x.ders + '|' + seviye(x.sinif) === tur); if (r) return { s, r, n: p.salonlar[s].length, k: p.salonlar[s].slice().sort((x, y) => x.sira - y.sira).indexOf(r) + 1 }; } return null; };
    const zenginle = (o, liste) => liste.map(r => Object.assign(r, { dersAd: baslik(r.ders), adY: baslik(r.ad), kisa: kisaAd(r.ders) }));
    // Eksik kâğıt: tarayıcı yazıcının sıkıştığını ya da kâğıdın bittiğini bilemez; eksik sıraları basan kişi işaretler
    function eksik(a, salon) {
      const p = PLAN[a], L = (p.salonlar[salon] || []).slice().sort((x, y) => x.sira - y.sira);
      X.pencereAc(`<h2>${esc(salon)} salonu · eksik kâğıtlar</h2><div class="soluk">Kâğıt sıkıştıysa ya da bittiyse çıkmayan kâğıtların sıralarını işaretleyin ya da yazın (ör. 8, 10, 11). Yalnız onlar basılır; kapak basılmaz.</div>
        <div class="kbc-ayar"><input id="kbcEksYaz" placeholder="Sıralar: 8, 10, 11 ya da 8-11" style="width:260px"></div>
        <div class="kbc-eks">${L.map(r => `<label><input type="checkbox" value="${r.sira}"> <b>Sıra ${r.sira}</b> <span class="soluk kucuk">${esc(baslik(r.ad))}</span></label>`).join('')}</div>
        <div class="kbc-ayar" style="justify-content:flex-end"><button class="ikincil" id="kbcEksVaz">Vazgeç</button><button class="birincil" id="kbcEksBas">Yalnız bunları bas</button></div>`);
      document.getElementById('kbcEksVaz').onclick = () => X.pencereKapat();
      document.getElementById('kbcEksBas').onclick = async () => {
        const set = new Set([...document.querySelectorAll('.kbc-eks input:checked')].map(i => +i.value));
        for (const par of String(document.getElementById('kbcEksYaz').value).split(/[,;\s]+/)) { const m = /^(\d+)(?:-(\d+))?$/.exec(par); if (m) for (let i = +m[1]; i <= +(m[2] || m[1]); i++) set.add(i); }
        const gecerli = new Set(L.map(r => r.sira)), sec = new Set([...set].filter(x => gecerli.has(x)));
        if (!sec.size) { uyar('Bu salonda o sıralar yok. Sıra numaralarını kontrol edin.'); return; }
        X.pencereKapat(); const o = oturumlar.find(x => x.anahtar === a);
        await bas(a, [salon], `Kelebek-${o.tarih}-${o.ders}ders-${salon}-eksik-${[...sec].sort((x, y) => x - y).join('-')}.pdf`, { siralar: sec });
      };
    }
    // Tek öğrenci kâğıdı: numaradan o günkü oturum, ders, salon ve sıra bulunur (zarflanmış salonda da çalışır)
    function tekBul() {
      const inp = kutu.querySelector('#kbcTekNo'); if (inp) tekNo = String(inp.value || '').trim(); const no = tekNo, yer = kutu.querySelector('#kbcTekSonuc'); if (!yer) return;
      if (!/^\d+$/.test(no)) { yer.innerHTML = '<div class="soluk kucuk">Okul numarasını yazın.</div>'; return; }
      const bulunan = [];
      for (const o of oturumlar.filter(x => x.tarih === gun)) { const p = PLAN[o.anahtar]; if (!p || !p.salonlar) continue;
        for (const [s, L] of Object.entries(p.salonlar)) { const r = L.find(x => String(x.no) === no); if (r) bulunan.push({ o, s, r }); } }
      if (!bulunan.length) { yer.innerHTML = `<div class="kbc-uyari">${esc(no)} numaralı öğrencinin ${esc(tarihYaz(gun, true))} günü Kelebek'te sınavı yok.</div>`; return; }
      yer.innerHTML = bulunan.map(({ o, s, r }) => { const tur = r.ders + '|' + seviye(r.sinif), k = bellek(o.anahtar)[tur], once = ((DURUM[o.anahtar] || {}).tek || {})[no] || [];
        return `<div class="kbc-satir">${imge(k && k.onay ? 'tamam' : 'uyari')}<div class="kbc-ad"><b>${esc(baslik(r.ad))} · ${esc(r.sinif)}</b><small>${o.ders}. ders · ${esc(baslik(r.ders))} · ${esc(s)} salonu, sıra ${r.sira}${once.length ? ` · bu öğrenciye bugün ${once.length} kez tek kâğıt basıldı` : ''}</small></div>
          <div class="kbc-dug">${k && k.onay && !k.bos ? `<button class="birincil" data-tekbas="${esc(o.anahtar)}|${esc(no)}">Kâğıdını bas</button>` : `<span class="soluk kucuk">Önce ${esc(baslik(r.ders))} ${seviye(r.sinif)}. sınıf kâğıdını yükleyip ilk kâğıdı onaylayın</span>`}</div></div>`; }).join('');
    }
    async function tekBas(a, no) {
      const once = ((DURUM[a] || {}).tek || {})[no] || [];
      if (once.length && !await onayla(`Bu öğrenciye bu oturumda daha önce ${once.length} kez tek kâğıt basıldı (son: ${new Date(once[once.length - 1].z * 1000).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}). Yine de basılsın mı?`)) return;
      const p = PLAN[a], o = oturumlar.find(x => x.anahtar === a), salon = Object.keys(p.salonlar).find(s => p.salonlar[s].some(r => String(r.no) === no));
      await bas(a, [salon], `Kelebek-${o.tarih}-${o.ders}ders-${no}.pdf`, { tekNo: no }); tekBul();
    }
    async function kontrol(a, tur) {   // İlk kâğıt kontrolü: o türün ilk öğrencisinin 1. sayfası, basılacağı gibi
      const p = PLAN[a], k = bellek(a)[tur], o = oturumlar.find(x => x.anahtar === a), ilk = ornekOgr(p, tur); if (!k || !ilk) return;
      const r = zenginle(o, [{ salon: ilk.s, k: ilk.k, n: ilk.n, sira: ilk.r.sira, no: String(ilk.r.no), ad: ilk.r.ad, sinif: ilk.r.sinif, ders: ilk.r.ders, sv: seviye(ilk.r.sinif), tur }])[0];
      const n = turlar(p).find(t => t.tur === tur), s0 = k.sayfalar[0], A = k.alanlar;
      const bul = [['Adı ve Soyadı', A.ad], ['Sınıfı/Şubesi', A.sinif || A.sinifno], ['Öğrenci Numarası', A.no || A.sinifno]].map(([ad, v]) => [ad + (v ? '' : ' bulunamadı'), !!v]);
      bul.push([s0.ust >= SERIT_GEREK ? `Üst boşluk ${s0.ust.toFixed(1).replace('.', ',')} mm` : s0.alt >= SERIT_GEREK ? `Üstte yer yok, alt boşluk ${s0.alt.toFixed(1).replace('.', ',')} mm` : 'Kenarlarda ince satır için yer yok', s0.ust >= SERIT_GEREK || s0.alt >= SERIT_GEREK]);
      const eks = bul.filter(x => !x[1]).map(x => x[0]); if (k.sigmaz) eks.push(`${k.sigmaz} öğrencinin bilgisi yerine sığmıyor`);
      kontrolde = { a, tur }; window.scrollTo(0, 0);
      kutu.innerHTML = `<div class="kbc-bas"><button class="kbc-ok" id="kbcVazgec" data-ustgeri aria-label="Geri">${OK('sol')}</button><div class="kbc-bas-ad"><h1>Kelebek sınav çıktıları</h1><div class="soluk">İlk kâğıt kontrolü · ${esc(baslik(r.ders))} · ${r.sv}. sınıf · ${n ? n.n : ''} kâğıt</div></div></div>
        <div class="kbc-kt"><div class="kart kbc-kt-on"><div class="kbc-tuval"><canvas id="kbcOn"></canvas></div>
          <div class="kbc-ayar"><span class="soluk">Ad yerini kaydır</span>${['sol', 'sag', 'yukari', 'asagi'].map(y => `<button class="kbc-ok" data-kay="${y}" aria-label="${{ sol: 'Sola', sag: 'Sağa', yukari: 'Yukarı', asagi: 'Aşağı' }[y]}">${OK(y)}</button>`).join('')}<span class="soluk kucuk">Ayar ${esc(baslik(r.ders))} ${r.sv}. sınıfın bütün kâğıtlarına uygulanır. <span id="kbcKay"></span></span></div></div>
          <div class="kart kbc-kt-yan"><b>Kâğıtta bulunanlar</b><div id="kbcBulunan">${bul.map(([ad, v]) => `<div class="kbc-satir">${imge(v ? 'tamam' : 'uyari')}<span>${esc(ad)}</span></div>`).join('')}</div>
            <div class="soluk kucuk">Yerler kâğıdın kendi yazılarından bulundu; sabit yer kullanılmaz. Sorulara ve sayfa düzenine dokunulmaz.</div></div></div>
        ${eks.length || k.uyari ? `<div class="kart kbc-kt-uyari">${imge('uyari')}<div><b>${eks.length ? 'Bu kâğıtta bazı yerler bulunamadı' : 'Bu kâğıtta dikkat edilecek bir şey var'}</b><div class="soluk kucuk">${esc([eks.length ? eks.join(', ') + '. Atlas tahmin etmez; bulunamayan bilgiler yalnız ince satıra yazılır' : '', k.uyari || ''].filter(Boolean).map(t => t.replace(/\.$/, '')).join('. '))}.</div></div></div>` : ''}
        <div class="kbc-kt-son"><span class="soluk kucuk">Her dersin ilk kâğıdı onaylanmadan o ders basılmaz.</span><span class="kbc-dug"><button class="kbc-sol" id="kbcKaldir">Kâğıdı kaldır</button><button class="ikincil" id="kbcYer">Yeri düzelt</button><button class="birincil" id="kbcDogru">Doğru, basıma geç</button></span></div>`;
      const cv = document.getElementById('kbcOn');
      async function goster() {
        const bayt = await pdfUret(window.PDFLib, { [tur]: k }, [r], FONT, { tarih: o.tarih, dersNo: o.ders, kod: X.kbKod(p), okul: X.okul, kapak: false });
        const d = await pdfjs.getDocument({ data: bayt.slice() }).promise, pg = await d.getPage(1), v0 = pg.getViewport({ scale: 1 }), v = pg.getViewport({ scale: Math.min(1.6, 900 / v0.width) });
        cv.width = v.width; cv.height = v.height; await pg.render({ canvasContext: cv.getContext('2d'), viewport: v }).promise; await d.loadingTask.destroy();
        document.getElementById('kbcKay').textContent = (k.dx || k.dy) ? `kaydırma: ${k.dx} / ${k.dy} nokta` : '';
      }
      await goster();
      document.querySelectorAll('[data-kay]').forEach(b => b.onclick = async () => { const y = b.dataset.kay; if (y === 'sol') k.dx -= 2; if (y === 'sag') k.dx += 2; if (y === 'yukari') k.dy += 1.5; if (y === 'asagi') k.dy -= 1.5; k.onay = false; await goster(); });
      const kapat = () => { kontrolde = null; ciz(); window.scrollTo(0, 0); };
      document.getElementById('kbcVazgec').onclick = kapat;
      document.getElementById('kbcKaldir').onclick = () => { delete bellek(a)[tur]; kapat(); };
      document.getElementById('kbcYer').onclick = () => { const b = kutu.querySelector('[data-kay="yukari"]'); if (b) { b.scrollIntoView({ block: 'center' }); b.focus(); } };
      document.getElementById('kbcDogru').onclick = () => { k.onay = true; kapat(); };
    }
    async function bas(a, salonlar, dosyaAdi, sec) {   // sec: { siralar: Set, kapak: false, tekNo } eksik ya da tek öğrenci basımı
      if (mesgul) return; mesgul = true; const p = PLAN[a], o = oturumlar.find(x => x.anahtar === a), B = bellek(a), il = kutu.querySelector('#kbcIlerle');
      try {
        const liste = zenginle(o, dizilim(p, salonlar, seviye).filter(r => !sec || (sec.siralar ? sec.siralar.has(r.sira) : r.no === sec.tekNo))), t0 = performance.now();
        if (!liste.length) throw new Error('basılacak kâğıt yok');
        if (!await zkKilit(a, [...new Set(liste.map(r => r.tur))])) { mesgul = false; return; }
        const ilerle = async (i, n) => { if (il) il.innerHTML = `<div class="kart">Hazırlanıyor… ${i} / ${n} kâğıt<div class="kbc-cubuk"><i style="width:${Math.round(100 * i / n)}%"></i></div></div>`; await new Promise(r => setTimeout(r, 0)); };
        await ilerle(0, liste.length);
        const bayt = await pdfUret(window.PDFLib, B, liste, FONT, { tarih: o.tarih, dersNo: o.ders, kod: X.kbKod(p), okul: X.okul, gozcu: p.gozcu, yedek: sec ? 0 : yedek, cift, kapak: false }, ilerle);
        indir(bayt, dosyaAdi);
        const z = Math.floor(Date.now() / 1000); let kayitYok = false;
        try {   // dosya inmiş olur; "basıldı" kaydı internet yoksa yazılamaz, basımı durdurmaz
          if (!sec) for (const s of salonlar) await durumYaz(a, s, () => ({ basim: z, kim: X.eposta, imza: salonImza(p.salonlar[s]), zarf: null }));
          else if (sec.siralar) await durumYaz(a, salonlar[0], d => ({ eksik: (d.eksik || []).concat([{ z, kim: X.eposta, siralar: [...sec.siralar] }]) }));
          else await durumYaz(a, null, null, v => { v.tek = v.tek || {}; (v.tek[sec.tekNo] = v.tek[sec.tekNo] || []).push({ z, kim: X.eposta }); });
        } catch (er) { console.warn('kbcikti durum:', er); kayitYok = true; }
        if (il) il.innerHTML = `<div class="kart">${esc(dosyaAdi)} hazır: ${liste.length} kâğıt, ${(bayt.length / 1048576).toFixed(1)} MB, ${((performance.now() - t0) / 1000).toFixed(0)} sn. Dosyayı açıp yazdırın.${kayitYok ? '<br><b>İnternet bağlantısı yok: "basıldı" işareti kaydedilemedi.</b> Bağlantı gelince bu salonu yeniden bas düğmesiyle işaretleyebilirsiniz; dosya yine de hazır.' : ''}</div>`;
      } catch (e) { console.warn('kbcikti bas:', e); uyar('Çıktı hazırlanamadı: ' + (e.message || e)); if (il) il.innerHTML = ''; }
      mesgul = false; const not = il ? il.innerHTML : ''; ciz(); const il2 = kutu.querySelector('#kbcIlerle'); if (il2) il2.innerHTML = not;
    }
    // düğme verisi "oturum|tür" biçiminde; tür de "Ders|seviye" olduğu için yalnız ilk çizgiden ayrılır
    const ayir = v => { v = String(v || ''); const i = v.indexOf('|'); return i < 0 ? [v, ''] : [v.slice(0, i), v.slice(i + 1)]; };
    kutu.onclick = async e => {
      const t = e.target.closest('button,[data-yukle]'); if (!t || t.disabled) return; const ds = t.dataset;
      if (ds.gun) { gun = ds.gun; aktif = null; kontrolde = null; kutu.innerHTML = '<h1>Kelebek sınav çıktıları</h1><div class="soluk">Yükleniyor…</div>'; await gunAc(); return; }
      if (ds.kip) { kip = ds.kip; ciz(); return; }
      if (ds.zkyeni !== undefined) { t.disabled = true; t.textContent = 'Yükleniyor…'; await zkYukle(); ciz(); return; }
      if (ds.bitti) { const g = gun, il = kutu.querySelector('#kbcIlerle'); if (il) il.innerHTML = '<div class="kart soluk">Yükleniyor…</div>'; try { await gunYukle(); } catch (er) { uyar('Güncel plan alınamadı, bağlantı zayıf. Ekrandaki planla sürdürebilirsiniz.'); } if (g !== gun) return; aktif = ds.bitti; ciz(); window.scrollTo(0, 0); return; }   // basım ekranına geçerken plan ve salon durumları yeniden okunur (basımdan sonra değişen salon görünsün)
      if (ds.geri !== undefined) { aktif = null; ciz(); return; }
      if (ds.cikis !== undefined) { if (X.geriAc) X.geriAc(); else X.kelebekAc(); return; }   // yükleme ekranının geri oku: gelinen ekrana, yoksa Kelebek Sistemi'ne
      if (ds.kelebek !== undefined) { X.kelebekAc(); return; }
      if (ds.tekbul !== undefined) { tekBul(); return; }
      if (ds.zkal) { const [za, zt] = ayir(ds.zkal); await zkAl(za, zt); return; }
      if (ds.tekbas) { const [a, no] = ds.tekbas.split('|'); await tekBas(a, no); return; }
      const [a, b] = ayir(ds.kontrol || ds.kaldir || ds.bas || ds.zarf || ds.zarfac || ds.ibas || ds.tum || ds.itum || ds.eksik || ds.kunye || ds.kunyetum);
      if (ds.eksik) { eksik(a, b); return; }
      if (ds.kontrol) { await kontrol(a, b); return; }
      if (ds.kaldir) { delete bellek(a)[b]; ciz(); return; }
      const o = oturumlar.find(x => x.anahtar === a), on = o ? `Kelebek-${o.tarih}-${o.ders}ders` : 'Kelebek';
      if (ds.bas) { await bas(a, [b], `${on}-${b}-salonu.pdf`); return; }
      if (ds.kunye || ds.kunyetum) { if (mesgul) return; mesgul = true; const p = PLAN[a], S_ = ds.kunye ? [ayir(ds.kunye)[1]] : Object.keys(p.salonlar).sort(sinifSira);   // 31 Aralık 2026: künye ayrı dosya
        try { await araclar(taban); const bayt = await kunyeUret(window.PDFLib, zenginle(o, dizilim(p, S_, seviye)), FONT, { tarih: o.tarih, dersNo: o.ders, kod: X.kbKod(p), gozcu: p.gozcu });
          indir(bayt, `${on}-${ds.kunye ? S_[0] + '-salonu' : 'tum-salonlar'}-kunye.pdf`); } catch (er) { console.warn('kbcikti künye:', er); uyar('Künye hazırlanamadı: ' + (er.message || er)); }
        mesgul = false; return; }
      if (ds.tum) { const p = PLAN[a]; if (!await onayla(`${Object.keys(p.salonlar).length} salonun bütün kâğıtları tek dosyada hazırlansın mı?`)) return; await bas(a, Object.keys(p.salonlar).sort(sinifSira), `${on}-tum-salonlar.pdf`); return; }
      if (ds.zarf || ds.zarfac) {
        if (ds.zarfac && !await onayla(`${b} salonunun zarf işareti kaldırılsın mı?`)) return;
        try { await durumYaz(a, b, () => ({ zarf: ds.zarf ? { z: Math.floor(Date.now() / 1000), kim: X.eposta } : null })); } catch (er) { uyar('Durum kaydedilemedi (yetki ya da internet).'); }
        ciz(); return; }
      if (ds.ibas || ds.itum) {
        const p = PLAN[a], B = bellek(a), T = turlar(p).filter(t => B[t.tur] && (!ds.ibas || t.tur === b));
        const ad = T.map(t => [t.tur, t.n + ((B._yedek || {})[t.tur] ?? Math.max(3, Math.round(t.n * 0.03)))]);
        if (!await zkKilit(a, T.map(t => t.tur))) return;
        try { const bayt = await isimsizUret(window.PDFLib, B, ad); indir(bayt, `${on}-isimsiz${ds.ibas ? '-' + b.replace('|', '-') : ''}.pdf`.replace(/\s+/g, '-')); } catch (er) { uyar('Çıktı hazırlanamadı: ' + (er.message || er)); }
        return; }
    };
    kutu.onkeydown = e => { if (e.key === 'Enter' && e.target.id === 'kbcTekNo') tekBul(); };
    kutu.onchange = e => {
      const t = e.target, ds = t.dataset;
      if (ds.yukle) { const [a, b] = ayir(ds.yukle); yukle(a, b, t.files && t.files[0]); return; }
      if (ds.yedek !== undefined) { yedek = Math.max(0, Math.min(5, +t.value || 0)); ciz(); return; }   // kapak dahil sayfa sayısı yenilensin
      if (ds.cift !== undefined) { cift = t.checked; ciz(); return; }   // tek sayıda sayfalı kâğıtların notu güncellensin
      if (ds.iyedek) { const [a, b] = ayir(ds.iyedek), B = bellek(a); (B._yedek = B._yedek || {})[b] = Math.max(0, +t.value || 0); ciz(); }
    };
    async function gunAc() { const g = gun; try { await gunYukle(); } catch (e) { console.warn('kbcikti plan:', e && e.message); if (g === gun && X.bolum() === 'kbcikti') olmadi(e, gunAc); return; } if (g !== gun || ben !== X._sira) return; ciz(); araclar(taban).catch(() => {}); }
    await gunAc();
  }
  return { ac, hazirla, _motor: { kutuKaydir, gorunenOgeler, gom, koy, satirlar, etiketBul, baslikKontrol, salonImza, dizilim, pdfUret, isimsizUret, kunyeUret } };
})();
