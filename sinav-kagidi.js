// 29 Aralık 2026: Sınav kâğıdı — zümre başkanı ortak sınavın PDF'ini kendi cihazından yükler; baskı görevlisi ve idare
// Kelebek sınav çıktıları ekranında açar.
// ŞİFRELEME: PDF bu cihazda, dosyaya özel tek kullanımlık anahtarla kilitlenir (AES-GCM 256). Sunucu dosyayı kilitli saklar; anahtarını da
// kendi ana anahtarıyla kilitleyip yalnız idareye ve baskı görevlisine verir. Parola yok. Dosyanın hangi sınava ait olduğu da kilide girer:
// bir dersin kâğıdı başka dersin yerine konamaz.
window.UmalSinavKagidi = (() => {
  const EN_COK = 5 * 1024 * 1024;
  const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'], GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  const S = () => crypto.subtle, enc = new TextEncoder();
  const b64 = b => { b = new Uint8Array(b); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode.apply(null, b.subarray(i, i + 32768)); return btoa(s); };
  const coz64 = t => { const s = atob(t), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; };
  const rast = n => crypto.getRandomValues(new Uint8Array(n));
  const bag = (anahtar, tur) => enc.encode('atlas-sinav-kagidi|' + anahtar + '|' + tur);

  async function kilitle(anahtar, tur, bayt) {
    const ham = rast(32), iv = rast(12), k = await S().importKey('raw', ham, 'AES-GCM', false, ['encrypt']);
    return { p_iv: b64(iv), p_kod: b64(ham), p_veri: b64(await S().encrypt({ name: 'AES-GCM', iv, additionalData: bag(anahtar, tur) }, k, bayt)) };
  }
  async function coz(anahtar, tur, r) {
    const k = await S().importKey('raw', coz64(r.kod), 'AES-GCM', false, ['decrypt']);
    return new Uint8Array(await S().decrypt({ name: 'AES-GCM', iv: coz64(r.iv), additionalData: bag(anahtar, tur) }, k, coz64(r.veri)));
  }

  // ------------------------------------------------------------------ Zümre başkanının ekranı
  const STIL = `.szk-gun{margin:0 0 14px}.szk-gun>b{font-size:17px}.szk-satir{display:flex;align-items:center;gap:12px;padding:12px 0;border-top:1px solid var(--cizgi)}.szk-gun>.szk-satir:first-of-type{margin-top:10px}
.szk-ad{flex:1;min-width:0}.szk-ad b{display:block}.szk-ad small{display:block;color:var(--soluk);margin-top:2px;overflow-wrap:anywhere}.szk-ad small.ok{color:var(--yesil)}
.szk-im{width:22px;height:22px;flex:none;border-radius:50%;border:2px solid var(--soluk)}.szk-im.tamam{border-color:var(--yesil);background:radial-gradient(circle,var(--yesil) 0 35%,transparent 40%)}
.szk-dug{flex:none;min-width:104px;text-align:center;cursor:pointer}.szk-bilgi{margin:10px 0 14px}.szk-on{display:flex;flex-wrap:wrap;gap:14px;align-items:flex-start}.szk-on canvas{display:block;width:100%;height:auto;border-radius:10px;background:#fff}
.szk-tuval{flex:1 1 280px;max-width:440px}.szk-yan{flex:1 1 220px;display:grid;gap:10px}.szk-uyari{border:1px solid var(--turuncu);background:rgba(245,158,11,.1);color:var(--turuncu);border-radius:12px;padding:10px 14px;font-weight:700}
.szk-alt{display:flex;justify-content:flex-end;flex-wrap:wrap;gap:10px;margin-top:14px}`;
  const boy = n => n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
  const zamanYaz = z => { const d = new Date(z); return `${d.getDate()} ${AYLAR[d.getMonth()]} ${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`; };
  let pdfjs = null;
  async function ac(X) {
    const { sb, esc, uyar, kutu, baslik } = X, taban = new URL('.', location.href).href, BAS = '<h1>Sınav Kâğıdı Yükle</h1>';
    if (!document.getElementById('szkStil')) { const st = document.createElement('style'); st.id = 'szkStil'; st.textContent = STIL; document.head.appendChild(st); }
    kutu.innerHTML = BAS + '<div class="soluk">Yükleniyor…</div>';
    let V = null, mesgul = false;
    const oku = async () => { const { data, error } = await sb.rpc('umal_zk_benim'); if (error || !data || !data.ok) throw error || new Error((data && data.hata) || ''); V = data; };
    try { await oku(); } catch (e) { if (X.bolum() === 'zumrekagit') kutu.innerHTML = BAS + '<div class="kart soluk">Sınavlar alınamadı. İnterneti kontrol edip yeniden deneyin.</div>'; return; }
    function ciz() {
      if (X.bolum() !== 'zumrekagit') return;
      const G = new Map(), sv_ = s => +s.tur.split('|')[1] || 0; for (const s of (V.sinavlar || []).slice().sort((x, y) => x.anahtar.localeCompare(y.anahtar) || sv_(x) - sv_(y) || x.tur.localeCompare(y.tur, 'tr'))) (G.get(s.anahtar) || G.set(s.anahtar, []).get(s.anahtar)).push(s);
      if (!G.size) { kutu.innerHTML = BAS + '<div class="kart soluk">Yaklaşan ortak sınavınız yok.</div>'; return; }
      const eksik = (V.sinavlar || []).filter(s => !s.kagit && !s.basildi).length;
      kutu.innerHTML = BAS + `<div class="soluk">${V.yol === 2 ? eksik ? `${eksik} kâğıt bekleniyor.` : 'Bütün kâğıtlarınız yüklendi.' : ''}</div>
        <div class="kart szk-bilgi">${V.yol === 2 ? 'PDF şifreli gider; yalnız idare ve baskı görevlisi açabilir. Basılana kadar değiştirebilirsiniz. Sınav günü saat 17.00\'de silinir.' : 'Yükleme şu an kapalı. Sayfayı birazdan yenileyin.'}</div>`
        + [...G].map(([a, L]) => { const [, t, no] = a.split('_'), d = new Date(t + 'T12:00:00'), z = X.zil ? X.zil(t, +no) : '';
          return `<div class="kart szk-gun"><b>${d.getDate()} ${AYLAR[d.getMonth()]} ${GUNLER[d.getDay()]} · <span style="white-space:nowrap">${+no}. ders${z ? ' · ' + esc(z) : ''}</span></b>${L.map(s => { const [ders, sv] = s.tur.split('|'), k = s.kagit;
            const alt = s.basildi ? 'Basıldı, artık değiştirilemez' : k ? `Yüklendi · ${zamanYaz(k.zaman)} · ${k.sayfa}\u00a0sayfa · ${boy(k.boyut).replace(' ', '\u00a0')}` : `${s.n} öğrenci · bekleniyor`;
            return `<div class="szk-satir"><span class="szk-im ${k || s.basildi ? 'tamam' : ''}"></span><div class="szk-ad"><b>${esc(baslik(ders))} · ${esc(sv)}. sınıf</b><small class="${k || s.basildi ? 'ok' : ''}">${esc(alt)}</small>${k && !s.basildi ? `<small>${esc(k.dosya)}</small>` : ''}</div>
              ${V.yol === 2 && !s.basildi ? `<label class="${k ? 'ikincil' : 'birincil'} szk-dug">${k ? 'Değiştir' : 'PDF seç'}<input type="file" accept="application/pdf,.pdf" data-szk="${esc(s.anahtar)}|${esc(s.tur)}" hidden></label>` : ''}</div>`; }).join('')}</div>`; }).join('');
    }
    async function sec(s, dosya) {
      if (!dosya || mesgul) return; const [ders, sv] = s.tur.split('|');
      if (dosya.size > EN_COK) { uyar(`Bu dosya ${boy(dosya.size)}. En çok 5 MB yüklenebilir; daha büyük dosyayı baskı görevlisine elden verin.`); return; }
      mesgul = true; let bayt, doc, uyari = null;
      try {
        bayt = new Uint8Array(await dosya.arrayBuffer());
        if (String.fromCharCode(...bayt.slice(0, 5)) !== '%PDF-') { uyar('Bu dosya PDF değil. Word dosyasını önce PDF olarak kaydedin.'); return; }
        if (!pdfjs) { pdfjs = await import(taban + 'soru/pdf.min.mjs'); pdfjs.GlobalWorkerOptions.workerSrc = taban + 'soru/pdf.worker.min.mjs'; }
        doc = await pdfjs.getDocument({ data: bayt.slice() }).promise;
        if (await doc.getPermissions()) { uyar('Bu PDF düzenlemeye kilitli; üzerine ad yazılamaz. Kilitsiz hâlini yükleyin.'); return; }
        if (doc.numPages > 40) { uyar('Bu dosya 40 sayfadan uzun; sınav kâğıdı olduğunu kontrol edin.'); return; }
        const pg = await doc.getPage(1), v0 = pg.getViewport({ scale: 1 }), v = pg.getViewport({ scale: Math.min(2, 880 / v0.width) }), metin = (await pg.getTextContent()).items.map(i => i.str).join(' ');
        uyari = metin.trim() ? X.baslikKontrol ? X.baslikKontrol(metin, ders, sv) : null : 'Kâğıtta okunabilir yazı yok (taranmış olabilir). Doğru kâğıt olduğunu gözünüzle kontrol edin.';
        X.pencereAc(`<h2>${esc(baslik(ders))} · ${esc(sv)}. sınıf</h2><div class="szk-on"><div class="szk-tuval"><canvas id="szkOn"></canvas></div><div class="szk-yan">
          <div><b>${esc(dosya.name)}</b><div class="soluk kucuk">${doc.numPages} sayfa · ${boy(bayt.length)}</div></div>${uyari ? `<div class="szk-uyari">${esc(uyari)}</div>` : ''}
          <div class="soluk kucuk">Doğru dersin ve sınıfın kâğıdı olduğunu kontrol edin. Yükledikten sonra kâğıdı siz de açamazsınız; yalnız değiştirebilirsiniz.</div></div></div>
          <div class="szk-alt"><button class="ikincil" id="szkVaz">Vazgeç</button><button class="birincil" id="szkYukle">${s.kagit ? 'Eskisinin yerine yükle' : 'Yükle'}</button></div>`);
        const cv = document.getElementById('szkOn'); cv.width = v.width; cv.height = v.height; await pg.render({ canvasContext: cv.getContext('2d'), viewport: v }).promise;
      } catch (e) { console.warn('sınav kâğıdı oku:', e); uyar(e && e.name === 'PasswordException' ? 'Bu PDF parolalı. Parolasız hâlini yükleyin.' : 'PDF okunamadı. Dosyanın bozuk olmadığını kontrol edin.'); return; }
      finally { mesgul = false; }
      const sayfa = doc.numPages, kapat = () => { doc.loadingTask.destroy(); X.pencereKapat(); };
      document.getElementById('szkVaz').onclick = kapat;
      document.getElementById('szkYukle').onclick = async ev => {
        const b = ev.currentTarget; if (mesgul) return; mesgul = true; b.disabled = true; b.textContent = 'Yükleniyor…';
        try {
          const kl = await kilitle(s.anahtar, s.tur, bayt);
          const { data, error } = await X.israrla(() => sb.rpc('umal_zk_yukle', Object.assign({ p_anahtar: s.anahtar, p_tur: s.tur, p_dosya: dosya.name, p_sayfa: sayfa }, kl)));
          if (error) throw error;
          if (!data || !data.ok) { kapat(); uyar((data && data.hata) || 'Yüklenemedi.'); if (data && data.neden) { try { await oku(); } catch (e) {} ciz(); } return; }
          s.kagit = data.kagit; kapat(); ciz();
        } catch (e) { console.warn('sınav kâğıdı yükle:', e); b.disabled = false; b.textContent = 'Yeniden dene'; uyar('Kâğıt yüklenemedi. İnterneti kontrol edip yeniden deneyin.'); }
        finally { mesgul = false; }
      };
    }
    kutu.onclick = null; kutu.onkeydown = null;
    kutu.onchange = e => { const v = e.target.dataset.szk; if (!v) return; const i = v.indexOf('|'), s = V.sinavlar.find(x => x.anahtar === v.slice(0, i) && x.tur === v.slice(i + 1)), d = e.target.files && e.target.files[0]; e.target.value = ''; if (s) sec(s, d); };
    ciz();
  }
  return { ac, kilitle, coz, zamanYaz, boy };
})();
