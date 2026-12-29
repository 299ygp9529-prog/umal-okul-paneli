// 29 Aralık 2026: Sınav kâğıdı — zümre başkanı ortak sınavın PDF'ini kendi cihazından yükler; baskı görevlisi ve idare
// Kelebek sınav çıktıları ekranında açar.
// ŞİFRELEME: PDF bu cihazda, dosyaya özel tek kullanımlık anahtarla kilitlenir (AES-GCM 256). O anahtar da okulun açık anahtarıyla
// kilitlenir (RSA-OAEP 3072). Açık anahtar yalnız kilitler. Açabilen gizli anahtar sunucuda yalnız basım parolasıyla kilitli hâliyle durur;
// parola hiçbir isteğe girmez. Dosyanın hangi sınava ait olduğu da kilide girer: bir dersin kâğıdı başka dersin yerine konamaz.
window.UmalSinavKagidi = (() => {
  const EN_COK = 5 * 1024 * 1024, PB_TUR = 600000, HARF = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // parolada birbirine benzeyen 0/O, 1/I yok
  const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'], GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  const S = () => crypto.subtle, enc = new TextEncoder();
  const b64 = b => { b = new Uint8Array(b); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode.apply(null, b.subarray(i, i + 32768)); return btoa(s); };
  const coz64 = t => { const s = atob(t), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; };
  const rast = n => crypto.getRandomValues(new Uint8Array(n));
  const bag = (anahtar, tur) => enc.encode('atlas-sinav-kagidi|' + anahtar + '|' + tur);
  const izi = async spki => { const h = new Uint8Array(await S().digest('SHA-256', spki)); return [...h.slice(0, 8)].map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase().replace(/(.{4})(?=.)/g, '$1-'); };
  const parolaSade = p => String(p || '').toLocaleUpperCase('en-US').replace(/[^A-Z0-9]/g, '');
  const parolaUret = () => { let s = ''; while (s.length < 20) for (const x of rast(32)) if (s.length < 20) s += HARF[x & 31]; return s.replace(/(.{4})(?=.)/g, '$1-'); };   // 20 harf: 100 bit, tahminle açılamaz
  const paroladan = async (parola, tuz, tur, is) => S().deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: tuz, iterations: tur }, await S().importKey('raw', enc.encode(parolaSade(parola)), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, [is]);

  async function kur() {   // idare: yeni anahtar çifti ve parola (parola yalnız ekranda gösterilir)
    const c = await S().generateKey({ name: 'RSA-OAEP', modulusLength: 3072, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['encrypt', 'decrypt']);
    const spki = await S().exportKey('spki', c.publicKey), pk = await S().exportKey('pkcs8', c.privateKey), parola = parolaUret(), tuz = rast(16), iv = rast(12);
    const gizli = await S().encrypt({ name: 'AES-GCM', iv }, await paroladan(parola, tuz, PB_TUR, 'encrypt'), pk);
    return { parola, kayit: { p_imza: await izi(spki), p_acik: b64(spki), p_gizli: b64(gizli), p_tuz: b64(tuz), p_iv: b64(iv), p_tur: PB_TUR } };
  }
  async function kilitle(acik, anahtar, tur, bayt) {
    const spki = coz64(acik.spki); if (await izi(spki) !== acik.imza) throw new Error('Kilit anahtarı doğrulanamadı');
    const pub = await S().importKey('spki', spki, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
    const ham = rast(32), iv = rast(12), k = await S().importKey('raw', ham, 'AES-GCM', false, ['encrypt']);
    const veri = await S().encrypt({ name: 'AES-GCM', iv, additionalData: bag(anahtar, tur) }, k, bayt), sarili = await S().encrypt({ name: 'RSA-OAEP' }, pub, ham);
    return { p_imza: acik.imza, p_iv: b64(iv), p_sarili: b64(sarili), p_veri: b64(veri) };
  }
  async function gizliAc(a, parola) {   // yanlış parolada hata verir; dönen anahtar tarayıcıdan dışarı çıkarılamaz
    const pk = await S().decrypt({ name: 'AES-GCM', iv: coz64(a.iv) }, await paroladan(parola, coz64(a.tuz), a.tur, 'decrypt'), coz64(a.gizli));
    return S().importKey('pkcs8', pk, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['decrypt']);
  }
  async function coz(gizli, anahtar, tur, r) {
    const ham = await S().decrypt({ name: 'RSA-OAEP' }, gizli, coz64(r.sarili)), k = await S().importKey('raw', ham, 'AES-GCM', false, ['decrypt']);
    return new Uint8Array(await S().decrypt({ name: 'AES-GCM', iv: coz64(r.iv), additionalData: bag(anahtar, tur) }, k, coz64(r.veri)));
  }
  // "Bu bilgisayarda hatırla": anahtar tarayıcının kendi deposunda, dışa aktarılamaz biçimde; parola saklanmaz
  const depo = (kip, is) => new Promise((ok, red) => { let q; try { q = indexedDB.open('atlas-sinav-kagidi', 1); } catch (e) { return red(e); }
    q.onupgradeneeded = () => q.result.createObjectStore('a'); q.onerror = () => red(q.error);
    q.onsuccess = () => { const d = q.result, t = d.transaction('a', kip), r = is(t.objectStore('a')); t.oncomplete = () => { d.close(); ok(r && r.result); }; t.onerror = () => { d.close(); red(t.error); }; }; });
  const hatirla = (kim, imza, k) => depo('readwrite', s => { s.clear(); return s.put(k, kim + '|' + imza); });
  const hatirlanan = (kim, imza) => depo('readonly', s => s.get(kim + '|' + imza)).catch(() => null);
  const unut = () => depo('readwrite', s => s.clear()).catch(() => {});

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
      kutu.innerHTML = BAS + `<div class="soluk">${V.acik ? eksik ? `${eksik} kâğıt bekleniyor.` : 'Bütün kâğıtlarınız yüklendi.' : ''}</div>
        <div class="kart szk-bilgi">${V.acik ? 'PDF bu cihazda şifrelenir; yalnız baskı görevlisi ve idare açabilir. Basılana kadar değiştirebilirsiniz. Sınav günü saat 17.00\'de silinir.' : 'Yükleme henüz açılmadı. İdare basım parolasını kurunca buradan yükleyebilirsiniz.'}</div>`
        + [...G].map(([a, L]) => { const [, t, no] = a.split('_'), d = new Date(t + 'T12:00:00'), z = X.zil ? X.zil(t, +no) : '';
          return `<div class="kart szk-gun"><b>${d.getDate()} ${AYLAR[d.getMonth()]} ${GUNLER[d.getDay()]} · <span style="white-space:nowrap">${+no}. ders${z ? ' · ' + esc(z) : ''}</span></b>${L.map(s => { const [ders, sv] = s.tur.split('|'), k = s.kagit;
            const alt = s.basildi ? 'Basıldı, artık değiştirilemez' : k ? `Yüklendi · ${zamanYaz(k.zaman)} · ${k.sayfa}\u00a0sayfa · ${boy(k.boyut).replace(' ', '\u00a0')}` : `${s.n} öğrenci · bekleniyor`;
            return `<div class="szk-satir"><span class="szk-im ${k || s.basildi ? 'tamam' : ''}"></span><div class="szk-ad"><b>${esc(baslik(ders))} · ${esc(sv)}. sınıf</b><small class="${k || s.basildi ? 'ok' : ''}">${esc(alt)}</small>${k && !s.basildi ? `<small>${esc(k.dosya)}</small>` : ''}</div>
              ${V.acik && !s.basildi ? `<label class="${k ? 'ikincil' : 'birincil'} szk-dug">${k ? 'Değiştir' : 'PDF seç'}<input type="file" accept="application/pdf,.pdf" data-szk="${esc(s.anahtar)}|${esc(s.tur)}" hidden></label>` : ''}</div>`; }).join('')}</div>`; }).join('');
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
          const kl = await kilitle(V.acik, s.anahtar, s.tur, bayt);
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
  return { ac, kur, kilitle, gizliAc, coz, hatirla, hatirlanan, unut, zamanYaz, boy };
})();
