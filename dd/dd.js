// K-716: Ders Dosyaları — öğretmen dosya / link / test gönderir; dosyalar Atlas'ın Google Drive'ında ("Ders Dosyaları"),
// kayıt ve öğrenci etkileşimi Supabase'de (umal_dd, umal_dd_ogr, umal_dd_soru). Bütün ek özellikler isteğe bağlıdır:
// gönder ekranı sade açılır, "Daha fazla seçenek" içinde durur; öğretmen seçtiklerini varsayılanı yapabilir.
(function () {
  'use strict';
  let C = null, kok = null;
  const tr = 'tr-TR';
  const S = { L: [], OG: [], SO: [], OD: null, url: '', ekran: 'liste', sekme: 'ben', sec: null, T: null, dersler: [], siniflarim: [], ad: '', tsinif: '' };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = s => kok.querySelector(s);
  const sinifSira = (a, b) => a.localeCompare(b, tr, { numeric: true });
  const tarihYaz = t => new Date(t).toLocaleDateString(tr, { day: 'numeric', month: 'long' }) + ' ' + new Date(t).toLocaleTimeString(tr, { hour: '2-digit', minute: '2-digit' });
  const boyutYaz = b => b > 1048576 ? (b / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
  // seçimin kısa adı: tam seviyeler "12. sınıflar", kalanlar tek tek (ör. "10. sınıflar, 12-A, 12-B")
  const secimOzet = (sec, tum) => { if (tum.length && tum.every(x => sec.includes(x))) return 'bütün okul'; const P = [];
    [...new Set(tum.map(x => x.split('-')[0]))].forEach(v => { const L = tum.filter(x => x.split('-')[0] === v), S_ = L.filter(x => sec.includes(x)); if (!S_.length) return; if (S_.length === L.length) P.push(v + '. sınıflar'); else P.push(...S_); });
    return P.length > 4 ? P.slice(0, 3).join(', ') + ` +${P.length - 3}` : P.join(', '); };
  // PDF eklenince "Yazı" boşsa standart ödev yazısı (öğretmen değiştirebilir)
  const STANDART_YAZI = 'Konuyu pekiştirmek amacıyla hazırlanan ekteki çalışma sorularını bir sonraki dersimize kadar çözünüz. Çözemediğiniz soruları, soru numarasıyla birlikte buradan iletebilirsiniz.';
  const standartYaz = T => { if (!T.aciklama.trim() && [...T.dosyalar.map(f => f.type), ...T.mevcut.map(f => f.mime)].some(m => /pdf/.test(m || ''))) T.aciklama = STANDART_YAZI; };
  const SV_RENK = { '9': '#22e8ff', '10': '#3ef08a', '11': '#b06bff', '12': '#ff9a3a' };
  const ytId = u => (String(u || '').match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/) || [])[1] || '';
  const idare = () => ['bas', 'yonetici'].includes(C.rol);
  const VARS_ANAH = () => 'atlasDdVarsayilan:' + C.eposta;
  const VARS0 = { soru: true, tepki: true, calistim: true, tahta: true, zumre: false };
  const varsayilan = () => { try { return Object.assign({}, VARS0, JSON.parse(localStorage.getItem(VARS_ANAH()) || '{}')); } catch (e) { return Object.assign({}, VARS0); } };
  const SINAVLAR = [['1|1', '1. Dönem 1. Yazılı'], ['1|2', '1. Dönem 2. Yazılı'], ['2|1', '2. Dönem 1. Yazılı'], ['2|2', '2. Dönem 2. Yazılı']];

  // ---------------------------------------------------------------- Drive köprüsü (Apps Script)
  async function jwt() { const { data } = await C.sb.auth.getSession(); return data && data.session ? data.session.access_token : ''; }
  async function kopru(govde) {
    if (!S.url) throw new Error('Drive bağlantısı kurulmamış');
    const r = await fetch(S.url, { method: 'POST', body: JSON.stringify(Object.assign({ jwt: await jwt() }, govde)) });
    const j = await r.json(); if (!j.ok) throw new Error(j.hata || 'Drive hatası'); return j;
  }
  const b64 = blob => new Promise((ok, red) => { const f = new FileReader(); f.onload = () => ok(String(f.result).split(',')[1] || ''); f.onerror = () => red(f.error); f.readAsDataURL(blob); });
  async function driveYukle(blob, ad, mime) { const j = await kopru({ op: 'yukle', ad, mime: mime || blob.type || 'application/octet-stream', veri: await b64(blob) }); return { id: j.id, ad, mime: mime || blob.type, boyut: j.boyut || blob.size }; }
  async function driveOku(id) {
    const r = await fetch(S.url + '?id=' + encodeURIComponent(id)); const j = await r.json(); if (!j.ok) throw new Error(j.hata || 'Dosya okunamadı');
    const ham = atob(j.veri), u = new Uint8Array(ham.length); for (let i = 0; i < ham.length; i++) u[i] = ham.charCodeAt(i);
    return new Blob([u], { type: j.mime || 'application/octet-stream' });
  }
  // K-1101: paylaşımdaki PDF'ler sınıf tahtasına (umal-pdf/tahta/dd/ + umal_dd_tahtaya). Paylaşım bundan bağımsız kaydedilir; olmazsa yalnız uyarılır.
  async function tahtayaGonder(ddId, L) {
    let hata = 0, son = '';
    for (const x of L) {
      try {
        const blob = x.blob || await driveOku(x.id);
        if (blob.size > 40 * 1024 * 1024) throw new Error('40 MB\'tan büyük');
        const sha = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()))].map(b => b.toString(16).padStart(2, '0')).join('');
        const yol = 'tahta/dd/' + (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(36).slice(2)) + '.pdf';
        const up = await C.sb.storage.from('umal-pdf').upload(yol, blob, { contentType: 'application/pdf', upsert: false }); if (up.error) throw up.error;
        const ad = String(x.ad || 'belge.pdf'); const { data: r, error } = await C.sb.rpc('umal_dd_tahtaya', { p_dd: String(ddId), p_pdf: { yol, ad: /\.pdf$/i.test(ad) ? ad : ad + '.pdf', sha256: sha, boyut: blob.size } });
        if (error) throw error; if (!r || !r.ok) throw new Error((r && r.hata) || 'gönderilemedi');
      } catch (e) { hata++; son = C.hataYaz(e); }
    }
    if (!hata) return '';
    return (/umal_dd_tahtaya/.test(son) ? 'Paylaşım yapıldı; tahtaya göndermek için Supabase\'de 20261203100000_umal_dd_tahta.sql çalıştırılmalı.' : `Paylaşım yapıldı, ancak ${hata} PDF sınıf tahtasına gönderilemedi: ${son}`);
  }
  // 29 Aralık 2026 (Ahmet): paylaşımdaki PDF, Kuşa Gönder ile aynı yoldan Kuş'a konur: umal-testler/havuz + umal_havuz_yukle; Drive'daki PDF Havuzu'na
  // Öğretmenler odası tahtası koyar, 3 MB'a kadar olanı sınıf tahtaları beklemeden indirir. Kuş sınıf seviyesine göre ortaktır; seviyenin bütün
  // sınıfları seçilmediyse dosya adının sonuna sınıflar yazılır. Konanlar ayar.kus içinde durur ({i: ek sırası, s: seviye, id}); aynı ek ikinci kez konmaz.
  const BELGE_SERIDI = true;   // tahtadaki "Belge" şeridi; Kuş'a iniş gerçek tahtada görülünce kapanacak
  const KUS_HIZLI = 3 * 1048576, kimlik = () => crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (+c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> +c / 4).toString(16));
  const pdfMi = f => /pdf/i.test(f.mime || f.type || '') || /\.pdf$/i.test(f.ad || f.name || '');
  const kusSeviye = d => [...new Set((d.siniflar || []).map(x => String(x).split('-')[0]))].filter(x => ['9', '10', '11', '12'].includes(x));
  const kusKonan = d => (d.ayar && Array.isArray(d.ayar.kus) ? d.ayar.kus : []);
  const kusEksik = d => { const V = kusSeviye(d), K = kusKonan(d), E = []; (d.dosyalar || []).forEach((f, i) => { if (pdfMi(f)) V.forEach(s => { if (!K.some(k => k.i === i && k.s === s)) E.push({ i, s }); }); }); return E; };
  function kusAd(d, i, s, dolu) {
    const temiz = x => String(x || '').replace(/[\\/:*?"<>|\s]+/g, ' ').trim().replace(/^[.\s]+/, ''), P = (d.dosyalar || []).filter(pdfMi), dosya = temiz(String(d.dosyalar[i].ad || '').replace(/\.pdf$/i, ''));
    const secili = (d.siniflar || []).filter(x => x.split('-')[0] === s).sort(sinifSira), hepsi = [...new Set(C.ogrenciler().map(o => o.sinif))].filter(x => x.split('-')[0] === s);
    const ek = hepsi.length && hepsi.every(x => secili.includes(x)) ? '' : ` (${s}-${secili.map(x => x.slice(s.length + 1)).join(', ')})`;
    const kok_ = ((P.length > 1 && dosya ? temiz(d.baslik) + ' · ' + dosya : temiz(d.baslik) || dosya).replace(/\.pdf$/i, '') || 'Belge').slice(0, 140 - ek.length).trim();
    let ad = kok_ + ek; for (let k = 2; dolu.has(ad.toLocaleLowerCase(tr)); k++) ad = `${kok_}${ek} (${k})`;   // aynı ad varsa tahta yenisini indirmez
    dolu.add(ad.toLocaleLowerCase(tr)); return ad;
  }
  // 29 Aralık 2026 (Ahmet: büyük PDF beklemesin, Supabase'e yük binmesin): 3 MB'tan büyük PDF sunucuya hiç uğramaz; Drive köprüsü onu doğrudan PDF Havuzu'na
  // koyar, tahtalar Drive'dan indirir. Köprü yapamazsa (eski kod, 25 MB üstü, bağlantı) null döner ve eski yol sürer.
  const KOPRU_EN_COK = 25 * 1048576;
  async function kusKopru(g, boyut) {
    if (!(boyut > KUS_HIZLI && boyut <= KOPRU_EN_COK)) return null;
    try { const j = await kopru(Object.assign({ op: 'havuz' }, g)); return j.id && j.havuz_ad ? j : null; } catch (e) { return null; }
  }
  // bloblar: {ek sırası: Blob} (yeni yüklenen); yoksa Drive'dan okunur. Sonuç: kullanıcıya gösterilecek uyarı ('' = sorun yok)
  async function kusaKoy(d, bloblar) {
    const E = kusEksik(d); if (!E.length) return '';
    const buyuk = [], olmadi = [], K = []; let son = '';
    try {
      const V = [...new Set(E.map(e => e.s))], dolu = Object.fromEntries(V.map(s => [s, new Set()])), ekle = (s, y) => dolu[s].add(String(y).replace(/\.pdf$/i, '').toLocaleLowerCase(tr));
      const [a, b] = await Promise.all([C.sb.from('umal_havuz_liste').select('veri').eq('id', 1).maybeSingle(),
        C.sb.from('umal_havuz_yukle').select('ad,sinif,havuz_ad').in('sinif', V).eq('klasor', '').order('olusturma', { ascending: false }).limit(500)]);
      if (a.error) throw a.error; if (b.error) throw b.error;
      V.forEach(s => Object.keys((((a.data || {}).veri || {})[s] || {}).dosyalar || {}).filter(y => !y.includes('/')).forEach(y => ekle(s, y)));
      (b.data || []).forEach(r => { ekle(r.sinif, r.ad); if (r.havuz_ad) ekle(r.sinif, String(r.havuz_ad).split(/[\\/]/).pop()); });
      for (const i of [...new Set(E.map(e => e.i))]) {
        const f = d.dosyalar[i], yol = 'havuz/' + kimlik() + '.pdf'; let kondu = 0, yuklendi = false;
        try {
          const by = bloblar && bloblar[i] ? bloblar[i].size : +f.boyut || 0; let kalan = E.filter(e => e.i === i);
          if (f.id && by > KUS_HIZLI) { const K2 = [];
            for (const e of kalan) { const ad = kusAd(d, i, e.s, dolu[e.s]), j = await kusKopru({ id: f.id, sinif: e.s, klasor: '', ad }, by); if (!j) { dolu[e.s].delete(ad.toLocaleLowerCase(tr)); K2.push(e); continue; }
              const id = kimlik(), { error } = await C.sb.from('umal_havuz_yukle').insert({ id, ad, sinif: e.s, klasor: '', hazirlayan: C.eposta, boyut: by, yol: 'havuz/drive-' + j.id, havuzda: new Date().toISOString(), havuz_ad: j.havuz_ad });
              if (error) { try { await kopru({ op: 'havuzSil', id: j.id }); } catch (e2) {} throw error; }
              K.push({ i, s: e.s, id, drive: j.id }); }
            kalan = K2; if (!kalan.length) continue; }
          const blob = (bloblar && bloblar[i]) || (f.url ? await fetch(f.url).then(r => { if (!r.ok) throw new Error('Dosya okunamadı'); return r.blob(); }) : await driveOku(f.id));
          if (blob.size > 40 * 1048576) throw new Error('40 MB\'tan büyük');
          const bas = new Uint8Array(await blob.slice(0, 4).arrayBuffer()); if (String.fromCharCode(...bas) !== '%PDF') throw new Error('PDF açılamadı');
          const up = await C.sb.storage.from('umal-testler').upload(yol, blob, { contentType: 'application/pdf', upsert: false }); if (up.error) throw up.error; yuklendi = true;
          for (const { s } of kalan) {
            const id = kimlik(), { error } = await C.sb.from('umal_havuz_yukle').insert({ id, ad: kusAd(d, i, s, dolu[s]), sinif: s, klasor: '', hazirlayan: C.eposta, boyut: blob.size, yol }); if (error) throw error;
            K.push({ i, s, id }); kondu++;
          }
          if (blob.size > KUS_HIZLI) buyuk.push(f.ad);
        } catch (e) { son = C.hataYaz(e); olmadi.push(f.ad); if (yuklendi && !kondu) { try { await C.sb.storage.from('umal-testler').remove([yol]); } catch (e2) {} } }
      }
    } catch (e) { son = C.hataYaz(e); olmadi.push(...new Set(E.map(e_ => d.dosyalar[e_.i].ad))); }
    if (K.length) {
      d.ayar = Object.assign({}, d.ayar, { kus: [...kusKonan(d), ...K] });
      try { const r = await C.sb.from('umal_dd').update({ ayar: d.ayar }).eq('id', d.id); if (r.error) await C.sb.from('umal_dd').update({ ayar: d.ayar }).eq('id', d.id); } catch (e) {}
    }
    return [olmadi.length ? `Kuş'a konamadı: ${olmadi.join(', ')} (${son}). Paylaşımı açıp "Kuş'a koy" ile yeniden deneyin.` : '',
      buyuk.length ? `3 MB'tan büyük: ${buyuk.join(', ')}. Tahtalara, Öğretmenler odası tahtası açıkken iner.` : ''].filter(Boolean).join(' ');
  }
  async function havuzdanSil(drive, id) {   // köprüyle konan PDF'i Öğretmenler odası tahtasını beklemeden havuzdan kaldırır; olmazsa o tahta açılınca siler
    try { await kopru({ op: 'havuzSil', id: drive }); await C.sb.rpc('umal_havuz_kopru_silindi', { p_id: id }); } catch (e) {}
  }
  async function kustanSil(L) {   // L: silinen paylaşımın ayar.kus kayıtları; yalnız gönderen silebilir (umal_havuz_sil)
    let hata = 0; for (const k of L) { try { const { error } = await C.sb.rpc('umal_havuz_sil', { p_id: k.id }); if (error) hata++; else if (k.drive) await havuzdanSil(k.drive, k.id); } catch (e) { hata++; } } return hata;
  }
  async function dosyaAc(f) {
    if (window.atlasPdfAc && /\/umal-testler\/odev\/[\w-]+\.pdf$/.test(f.url || '')) return window.atlasPdfAc(f.url, String(f.ad || 'PDF').replace(/\.pdf$/i, ''));   // 23 Aralık 2026
    const w = window.open('', '_blank'); if (w) w.document.write('<p style="font:16px system-ui;padding:20px">Dosya açılıyor…</p>');
    try { const blob = f.url ? await (await fetch(f.url)).blob() : await driveOku(f.id); const u = URL.createObjectURL(blob); if (w) w.location.href = u; else window.open(u, '_blank'); }
    catch (e) { if (w) w.close(); C.uyar('Dosya açılamadı: ' + C.hataYaz(e)); }
  }

  // ---------------------------------------------------------------- küçültme (resim → JPEG; büyük taranmış PDF → sayfa resimlerinden yeni PDF)
  const yukleBetik = src => new Promise((ok, red) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => red(new Error(src + ' yüklenemedi')); document.head.appendChild(s); });
  async function resimKucult(file) {
    if (!/^image\/(jpeg|png|webp|heic|heif)/.test(file.type) || file.size < 350 * 1024) return file;
    const bmp = await createImageBitmap(file); const k = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
    const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
    const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(bmp, 0, 0, cv.width, cv.height);
    const b = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', 0.8)); return b && b.size < file.size ? new File([b], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : file;
  }
  async function pdfKucult(file, bilgi) {
    if (file.size < 1.5 * 1048576) return file;
    try {
      const pdfjs = await import(new URL('soru/pdf.min.mjs', location.href).href); pdfjs.GlobalWorkerOptions.workerSrc = new URL('soru/pdf.worker.min.mjs', location.href).href;
      if (!window.PDFLib) await yukleBetik(new URL('soru/pdf-lib.min.js', location.href).href);
      const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise; if (doc.numPages > 60) return file;
      const yeni = await window.PDFLib.PDFDocument.create();
      for (let i = 1; i <= doc.numPages; i++) {
        bilgi(`PDF küçültülüyor · sayfa ${i}/${doc.numPages}`);
        const p = await doc.getPage(i), v0 = p.getViewport({ scale: 1 }), k = Math.min(2, 1400 / v0.width), v = p.getViewport({ scale: k });
        const cv = document.createElement('canvas'); cv.width = Math.round(v.width); cv.height = Math.round(v.height);
        await p.render({ canvasContext: cv.getContext('2d'), viewport: v }).promise;
        const jb = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', 0.72)), img = await yeni.embedJpg(await jb.arrayBuffer());
        const sy = yeni.addPage([v0.width, v0.height]); sy.drawImage(img, { x: 0, y: 0, width: v0.width, height: v0.height });
      }
      const out = new Blob([await yeni.save()], { type: 'application/pdf' });
      return out.size < file.size * 0.7 ? new File([out], file.name, { type: 'application/pdf' }) : file;
    } catch (e) { return file; }
  }

  // ---------------------------------------------------------------- veri
  async function yukle() {
    const [a, b, c, u] = await Promise.all([
      C.sb.from('umal_dd').select('*').order('olusturma', { ascending: false }).limit(800),
      C.sb.from('umal_dd_ogr').select('*').limit(20000),
      C.sb.from('umal_dd_soru').select('*').order('olusturma').limit(5000),
      C.sb.from('umal_ayarlar').select('deger').eq('anahtar', 'dd_drive_url').maybeSingle()]);
    if (a.error) throw a.error;
    S.L = a.data || []; S.OG = b.data || []; S.SO = c.data || []; S.url = (u && u.data && u.data.deger) || '';
    if (!S.url) { try { const { data } = await C.sb.rpc('umal_dd_ayar'); if (data) { S.url = data.url || ''; S.ksLink = data.kisayol || ''; } } catch (e) {} }   // K-716p: öğretmen umal_ayarlar'ı okuyamaz
  }
  async function benimBilgim() {
    try { const { data } = await C.sb.from('umal_ogretmenler').select('ad').eq('eposta', C.eposta).maybeSingle(); S.ad = (data && data.ad) || ''; } catch (e) {}
    const P = await C.programYukle().catch(() => ({ siniflar: {} })), ders = new Map(), sin = new Set();
    const ad = String(S.ad || '').toLocaleUpperCase(tr).replace(/\s+/g, ' ').trim();
    if (ad) Object.entries(P.siniflar || {}).forEach(([s, H]) => Object.values(H || {}).forEach(c => { if (!c || !c.ders) return; const og = [].concat(c.ogretmen || []).map(x => String(x).toLocaleUpperCase(tr).replace(/\s+/g, ' ').trim());
      if (og.some(x => x === ad || x.includes(ad) || ad.includes(x))) { String(c.ders).split(/\s*\/\s*/).forEach(d => ders.set(C.dersAnahtar(d), d.replace(/\s*\([^)]*\)\s*$/, ''))); sin.add(s); } }));
    S.dersler = [...ders.values()]; S.siniflarim = [...sin].sort(sinifSira);
    if (C.rol === 'rehberlik' && !S.dersler.includes('Rehberlik')) S.dersler.unshift('Rehberlik');
  }
  const kim = d => { if (d.yukleyen === C.eposta) return 'Siz'; if (d.yukleyen_ad) return C.baslik(d.yukleyen_ad); const k = C.kisiAd(d.yukleyen, ''); return k === 'Rehberlik öğretmeni' ? String(d.yukleyen || '').split('@')[0] : k; };
  const ogrOf = id => S.OG.filter(g => g.dosya === id);
  const soruOf = id => S.SO.filter(s => s.dosya === id);
  const hedefler = d => { const O = C.ogrenciler(); return d.ogrenciler && d.ogrenciler.length ? O.filter(o => d.ogrenciler.includes(String(o.no))) : O.filter(o => (d.siniflar || []).includes(o.sinif)); };

  // ---------------------------------------------------------------- giriş
  async function ac(el, ctx) {
    C = ctx; kok = el; kok.innerHTML = '<div class="kart soluk">Atlas Sınıf yükleniyor…</div>';
    await C.ogrencileriYukle().catch(() => []);
    try { await yukle(); } catch (e) {
      if (/umal_dd/.test(C.hataYaz(e))) { kok.innerHTML = '<div class="kart">Atlas Sınıf için Supabase\'de <b>20261117030000_umal_ders_dosyalari.sql</b> çalıştırılmalı.</div>'; return; }
      kok.innerHTML = `<div class="kart kirmizi">Yüklenemedi: ${esc(C.hataYaz(e))}</div>`; return;
    }
    await benimBilgim();
    S.ekran = 'liste';
    if (C.gelen && C.gelen.tur === 'gelenhata') { ciz(); C.uyar('Kısayoldan gelen dosya yüklenemedi: ' + C.gelen.v); return; }
    if (C.gelen && C.gelen.tur === 'gelen') { try { const g = JSON.parse(C.gelen.v); if (g && g.id) { S.T = yeniTaslak(); S.T.mevcut = [{ id: g.id, ad: g.ad, mime: g.mime, boyut: g.boyut }]; S.T.baslik = String(g.ad || '').replace(/\.\w+$/, '').replace(/[-_]+/g, ' '); S.T.kisayol = true; standartYaz(S.T); S.ekran = 'yeni'; } } catch (e) {} }
    ciz();
  }
  function ciz() { ({ liste: listeCiz, yeni: yeniCiz, takip: takipCiz, ayar: ayarCiz, kisayol: kisayolCiz })[S.ekran](); }

  // ---------------------------------------------------------------- liste
  function ozet(d) {
    let H = hedefler(d), G = ogrOf(d.id), so = soruOf(d.id);
    if (S.sf) { H = H.filter(o => o.sinif === S.sf); const N = new Set(H.map(o => String(o.no))); G = G.filter(g => N.has(String(g.no))); so = so.filter(x => x.sinif === S.sf); }   // 19 Aralık 2026: sınıf seçiliyse sayılar yalnız o sınıfın
    const acan = G.filter(g => g.acti).length, yeniSoru = so.filter(s => !s.cevap).length;
    return { n: H.length, acan, anl: G.filter(g => g.tepki === 'anladim').length, tek: G.filter(g => g.tepki === 'tekrar').length, cal: G.filter(g => g.calistim).length, so: so.length, yeniSoru };
  }
  // 19 Aralık 2026: kendi PDF paylaşımında "Ödev olarak ata" — soru sayısını Atlas PDF'ten bulur, ödev sistemine (umal_odev) her sınıf için ekler.
  // Verildi işareti: öğretmenin ödev listesi (umal_odev_ogretmen) Atlas Sınıf açılınca bir kez okunur; ad eşleşmesi kart başlığı ya da bu cihazda kayıtlı ödev adıyla.
  const ddSiniflar = d => { if ((d.ogrenciler || []).length) { const O = C.ogrenciler() || [], N = new Set(d.ogrenciler.map(String)); return [...new Set(O.filter(o => N.has(String(o.no))).map(o => o.sinif))]; } return d.siniflar || []; };   // paylaşımın gittiği sınıflar (seçili öğrencilerinkiler dahil)
  const pdfDosya = d => (d.dosyalar || []).find(f => /pdf/i.test(f.mime || '') || /\.pdf$/i.test(f.ad || ''));
  const odAd = t => String(t || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  const odKayitAd = id => { try { return localStorage.getItem('atlasDdOdev:' + id) || ''; } catch (e) { return ''; } };
  const odAtanabilir = (d, tur) => !!(C.odevPdf && tur === 'PDF' && d.yukleyen === C.eposta && (d.siniflar || []).length && pdfDosya(d));
  function odVerilen(d) {
    if (!Array.isArray(S.OD)) return [];
    const A = new Set([odAd(d.baslik), odAd(odKayitAd(d.id))].filter(Boolean));
    return S.OD.filter(o => o.benim && o.kaynak === 'pdf' && A.has(odAd(o.kaynak_ad)) && (d.siniflar || []).includes(o.sinif));
  }
  function odevAtaHtml(d, tur) {
    if (!odAtanabilir(d, tur)) return '';
    const V = odVerilen(d), IK = '<path d="M4 5.5A2 2 0 0 1 6 4h5v15H6a2 2 0 0 0-2 1.5z"/><path d="M20 5.5A2 2 0 0 0 18 4h-5v15h5a2 2 0 0 1 2 1.5z"/><path d="m14.6 11.9 1.5 1.5 2.9-3.1"/>';
    const svg = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
    if (V.length) { const sn = [...new Set(V.map(o => o.sinif))].sort(sinifSira), ts = V.map(o => o.teslim).sort().pop();
      return `<span class="dd-k-alt"><span class="dd-k-odev verildi" role="button" tabindex="0" data-ddodev="${d.id}">${svg('<path d="M5.5 12.5l4.3 4.3L18.5 8"/>')}<span>Ödev verildi · ${esc(sn.join(', '))} · teslim ${esc(new Date(ts + 'T12:00:00').toLocaleDateString(tr, { day: 'numeric', month: 'long' }))}</span></span>`; }
    return `<span class="dd-k-alt"><span class="dd-k-odev" role="button" tabindex="0" data-ddodev="${d.id}">${svg(IK)}<span>Ödev Ver</span></span>`;
  }
  function odevAta(d) {
    const f = pdfDosya(d); if (!f) return;
    C.odevPdf({ baslik: odKayitAd(d.id) || d.baslik, ders: d.ders, siniflar: (d.siniflar || []).slice().sort(sinifSira), verilen: [...new Set(odVerilen(d).map(o => o.sinif))],
      pdf: async () => f.url ? await (await fetch(f.url)).blob() : await driveOku(f.id),
      bitti: ad => { try { localStorage.setItem('atlasDdOdev:' + d.id, odAd(ad)); } catch (e) {} S.OD = null; if (S.ekran === 'liste') listeCiz(); } });
  }
  function odYukle() {
    if (S.OD !== null || !C.odevListem) return;   // takvim için verdiğim ödevler her zaman okunur
    S.OD = 'yukleniyor'; C.odevListem().then(L => { S.OD = L; if (S.ekran === 'liste' && kok && kok.isConnected) listeCiz(); }, () => { S.OD = []; });
  }
  function satir(d, zumre) {
    const o = ozet(d), tur = d.tur === 'duyuru' ? 'DUYURU' : (d.dosyalar || []).some(f => /^video\//.test(f.mime || '')) || (d.tur === 'link' && ytId(d.link)) ? 'VİDEO' : d.tur === 'link' ? 'LİNK' : d.tur === 'test' ? 'TEST' : (((d.dosyalar || [])[0] || {}).mime || '').includes('pdf') ? 'PDF' : (((d.dosyalar || [])[0] || {}).mime || '').startsWith('image') ? 'RESİM' : 'DOSYA';
    const bekliyor = d.gorunme && new Date(d.gorunme) > new Date();
    const sahip = `<span class="dd-sahip ${d.yukleyen === C.eposta ? 'ben' : 'baska'}">${d.yukleyen === C.eposta ? 'Benim' : esc(kim(d))}</span>`;
    const meta = `${esc(d.ders)} · ${esc((d.ogrenciler || []).length ? d.ogrenciler.length + ' seçili öğrenci' : (d.siniflar || []).join(', '))} · ${esc(tarihYaz(d.gorunme || d.olusturma))}${bekliyor ? ' · <span class="turuncu">zamanlı</span>' : ''}`;
    const yuzde = o.n ? Math.round(o.acan * 100 / o.n) : 0, SI = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
    const kutu = (cls, ik, sayi, ad) => `<span class="dd-k-kutu ${cls}">${SI(ik)}<span><b>${sayi}</b><small>${ad}</small></span></span>`;
    const IK_GOZ = '<path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/>', IK_ANL = '<path d="M7.5 10.5v9h-3v-9zM7.5 10.5l3.6-6.3a1.8 1.8 0 0 1 3.3 1.2l-.6 3.6h5a2 2 0 0 1 2 2.3l-1.1 6.4a2 2 0 0 1-2 1.8H7.5"/>', IK_TEK = '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.6M12 17h.01"/>', IK_SORU = '<path d="M5 4.5h14a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-7.5L7 20.5V17H5a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2Z"/>';
    const sayilar = zumre ? '<span class="dd-al">Kendi sınıflarıma gönder</span>' : `<span class="dd-k-cubuk"><i style="width:${yuzde}%"></i></span><span class="dd-k-yuzde">%${yuzde}</span>
      <span class="dd-k-kutular">${kutu('', IK_GOZ, `${o.acan} / ${o.n}`, (d.tur === 'duyuru' ? 'Okudu' : 'Açtı') + (S.sf ? ' · ' + S.sf : ''))}${d.ayar && d.ayar.tepki === false ? '' : kutu(o.anl ? 'iyi' : '', IK_ANL, o.anl, 'Anladım') + kutu(o.tek ? 'uyari' : '', IK_TEK, o.tek, 'Tekrar')}${o.so ? kutu(o.yeniSoru ? 'uyari' : '', IK_SORU, o.so, o.yeniSoru ? 'soru · ' + o.yeniSoru + ' cevapsız' : 'Soru') : ''}</span>
      ${odevAtaHtml(d, tur)}<span class="dd-k-git">${d.tur === 'duyuru' ? 'Detay gör' : 'Kimler açtı'} <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9.5 6 6 6-6 6"/></svg></span>${odevAtaHtml(d, tur) ? '</span>' : ''}`;
    return `<button class="dd-satir dd-kart2" data-dd="${d.id}"${zumre ? ' data-zum="1"' : ''}><span class="dd-k-ust"><span class="dd-tur dd-${tur.toLocaleLowerCase('tr')}">${tur}</span><b class="dd-k-bas">${esc(d.baslik)}</b></span>
      <small class="dd-k-meta">${sahip} ${meta}</small>${sayilar}</button>`;   // 15 Aralık 2026: kart düzeni (tür etiketi başlığın yanında, açılma çubuğu, simgeli sayı kutuları)
  }
  // 19 Aralık 2026: yayınlanmasının üstünden 7 gün geçen paylaşım soluk ve listenin altında; teslimi geçmemiş ödevi olan kart üstte kalır
  function ddEski(d) { const z = new Date(d.gorunme || d.olusturma).getTime(); if (!(Date.now() - z >= 7 * 864e5)) return false;
    const bug = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10); return !odVerilen(d).some(o => o.teslim >= bug); }
  const ddEskiCiz = (L, f) => { const Y = L.filter(d => !ddEski(d)), E = L.filter(ddEski);
    return Y.map(f).join('') + (E.length ? `<div class="dd-eski-ayr"><span>1 haftadan eski</span></div>` + E.map(d => f(d).replace('class="dd-satir ', 'class="dd-satir dd-eskik ')).join('') : ''); };
  function turAdi(d) { return d.tur === 'duyuru' ? 'duyuru' : (d.dosyalar || []).some(f => /^video\//.test(f.mime || '')) || (d.tur === 'link' && ytId(d.link)) ? 'video' : d.tur === 'link' ? 'link' : d.tur === 'test' ? 'test' : 'dosya'; }   // 15 Aralık 2026: liste süzgeci için
  // ---- 24 Aralık 2026: öğretmen takvim yaprakları (paylaşımlar, verdiğim ödevler, sınıfın sınav günleri)
  const TG = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  const tkIso = z => { const d = new Date(z); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const tkTarih = t => new Date(t + 'T12:00:00').toLocaleDateString(tr, { day: 'numeric', month: 'long' });
  function tkSinavYukle() {
    if (S.TKV !== undefined || !C.takvimAl) return; S.TKV = null;
    C.takvimAl().then(t => { S.TKV = t; if (S.ekran === 'liste' && kok && kok.isConnected) listeCiz(); }, () => {});
  }
  function tkSinavlar(siniflar, b) {   // { tarih: [{ders, siniflar}] }
    const G = {}; if (!S.TKV) return G;
    for (const x of S.TKV.sinavlar || []) { if (!x.tarih || x.tarih < b || x.tarih > tkIso(Date.now() + 60 * 864e5)) continue;
      const sb_ = (S.TKV.subeler || []).find(y => y.tarih === x.tarih && y.ders === x.ders);
      for (const sf of siniflar) { const ad = (sb_ && sb_.subeler && sb_.subeler[sf]) || (x.siniflar || {})[sf] || (x.siniflar || {})[sf.split('-')[0]]; if (!ad) continue;
        const L = G[x.tarih] || (G[x.tarih] = []), k = L.find(y => y.ders === ad); if (k) k.siniflar.push(sf); else L.push({ ders: ad, siniflar: [sf] }); } }
    return G;
  }
  function tkOdev(o, b) {
    const n = (o.gunler || []).length, T = o.ogrenciler || [], eksik = T.filter(x => x.yapilan < n), acik = S.acikOd === o.id, bugun = o.teslim === b;
    return `<div class="tk-od${bugun ? ' bugun-teslim' : ''}"><button type="button" class="tk-od-bas" data-tkod="${o.id}" aria-expanded="${acik}"><small>${esc(o.sinif)} · Ödev · ${bugun ? 'bugün teslim' : 'teslim ' + esc(tkTarih(o.teslim))}</small><b>${esc(o.metin)}</b><span>${T.length - eksik.length} / ${T.length} öğrenci bitirdi${eksik.length ? ' · dokun, bitirmeyenleri gör' : ''}</span><i style="width:${T.length ? Math.round((T.length - eksik.length) * 100 / T.length) : 0}%"></i></button>
      ${acik ? `<div class="tk-eksik">${eksik.length ? `<button type="button" class="ikincil" data-tkhat="${o.id}">Bitirmeyen ${eksik.length} kişiye hatırlat</button>${eksik.map(x => `<div class="dd-ogr"><span>${esc(x.no)}</span><b>${esc(C.baslik(x.ad))}</b><em class="${x.yapilan ? 'soluk' : 'turuncu'}">${x.yapilan} / ${n}</em></div>`).join('')}` : '<div class="soluk kucuk">Herkes bitirdi.</div>'}</div>` : ''}</div>`;
  }
  function tkCiz(LG, zumKume, SN) {
    const b = tkIso(Date.now()), ileri = {}, gecmis = {}, ek = (H, t, h) => { (H[t] || (H[t] = [])).push(h); };
    for (const d of LG) { const t = tkIso(d.gorunme || d.olusturma); ek(t >= b ? ileri : gecmis, t, satir(d, zumKume.has(d.id))); }
    const OD_ = !S.tf && Array.isArray(S.OD) ? S.OD.filter(o => o.benim && (!S.sf || o.sinif === S.sf)) : [];
    for (const o of OD_) { if (o.teslim >= b) ek(ileri, o.teslim, tkOdev(o, b)); else ek(gecmis, String(o.verilis || o.teslim).slice(0, 10), tkOdev(o, b)); }
    const SV = S.tf ? {} : tkSinavlar(S.sf ? [S.sf] : SN, b);
    for (const [t, L] of Object.entries(SV)) for (const x of L) ek(ileri, t, `<div class="tk-sv"><small>Ortak sınav · ${esc(x.siniflar.join(', '))}</small><b>${esc(x.ders)}</b></div>`);
    const gunler = new Set([b, ...Object.keys(ileri)]);
    if (!S.tf && C.odevVer) for (let i = 1, n = 0; n < 5; i++) { const t = tkIso(Date.now() + i * 864e5), g = new Date(t + 'T12:00').getDay(); if (g && g < 6) { gunler.add(t); n++; } }
    const yaprak = (t, H, ekle) => { const d = new Date(t + 'T12:00'), bug = t === b;
      return `<div class="tk-g${bug ? ' tk-bug' : ''}"><div class="tk-y"><em>${bug ? 'Bugün' : esc(d.toLocaleDateString(tr, { month: 'long' }))}</em><b>${d.getDate()}</b><span>${TG[d.getDay()]}</span></div><div class="tk-k">${(H[t] || []).join('') || (ekle ? '' : '<div class="tk-bos">Bugün için kayıt yok.</div>')}${ekle && !bug && C.odevVer && !S.tf ? `<button type="button" class="tk-ekle" data-tkver="${t}">+ Bu güne teslimli ödev ver${SV[t] ? ' (sınav günü)' : ''}</button>` : ''}</div></div>`; };
    const P = Object.keys(gecmis).sort().reverse(), sinir = S.tkSinir || 12;
    return [...gunler].sort().map(t => yaprak(t, ileri, t !== b)).join('')
      + (P.length ? `<div class="tk-ayr"><span>Daha önce verilenler</span></div>${P.slice(0, sinir).map(t => yaprak(t, gecmis, false)).join('')}${P.length > sinir ? '<button type="button" class="ikincil tk-daha" data-tkdaha>Daha eski günleri göster</button>' : ''}` : '');
  }
  async function tkHatirlat(b) {
    const o = (S.OD || []).find(x => x.id === +b.dataset.tkhat); if (!o) return; const n = (o.gunler || []).length, L = (o.ogrenciler || []).filter(x => x.yapilan < n);
    b.disabled = true; let r = null, error = null; try { ({ data: r, error } = await C.sb.rpc('umal_odev_hatirlat', { p_id: o.id, p_nolar: L.map(x => String(x.no)) })); } catch (e) { error = e; }
    if (error || !r || !r.ok) { b.disabled = false; return C.uyar((r && r.hata) || 'Hatırlatma gönderilemedi: ' + C.hataYaz(error)); }
    b.textContent = 'Hatırlatıldı ✓';
  }

  function listeCiz() {
    const ben = S.L.filter(d => d.yukleyen === C.eposta), zumAnah = new Set(S.dersler.map(C.dersAnahtar));
    const zum = S.L.filter(d => d.zumre && d.yukleyen !== C.eposta && !d.kaynak && (!zumAnah.size || zumAnah.has(C.dersAnahtar(d.ders))));
    const zumKume = new Set(zum.map(d => d.id)), L = S.L.filter(d => idare() || d.yukleyen === C.eposta || zumKume.has(d.id));   // 8 Aralık 2026: Benim / Zümre / Tüm okul satırı kalktı; her kaydın yanında kime ait olduğu görünür
    const sekme = (v, ad, n) => `<button class="dd-seg-b ${S.sekme === v ? 'secili' : ''}" data-sekme="${v}"><span>${ad}</span>${n != null ? `<small>${n}</small>` : ''}</button>`;
    const SZ = [['', 'Tümü'], ['duyuru', 'Duyuru'], ['dosya', 'Dosya'], ['video', 'Video'], ['test', 'Test'], ['link', 'Link']].map(([k, ad]) => [k, ad, k ? L.filter(d => turAdi(d) === k).length : L.length]).filter(x => !x[0] || x[2]);
    if (S.tf && !SZ.some(x => x[0] === S.tf)) S.tf = '';
    const LT = S.tf ? L.filter(d => turAdi(d) === S.tf) : L;   // 15 Aralık 2026: tür süzgeci
    // 19 Aralık 2026: Sınıflarım şeridi — ders programındaki sınıflar; seçilen sınıf bu cihazda hatırlanır
    if (S.sf === undefined) { try { S.sf = localStorage.getItem('atlasDdSinif:' + C.eposta) || ''; } catch (e) { S.sf = ''; } }
    const SN = [...new Set(S.siniflarim)].filter(Boolean).sort(sinifSira);   // 19 Aralık 2026: yalnız ders programında girilen sınıflar (bütün okula giden paylaşımlar şeridi doldurmasın)
    if (S.sf && !SN.includes(S.sf)) S.sf = '';
    const LG = S.sf ? LT.filter(d => ddSiniflar(d).includes(S.sf)) : LT;
    const sinifOzet = () => { if (!S.sf) return ''; const bug = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
      const OD_ = Array.isArray(S.OD) ? S.OD.filter(o => o.benim && o.sinif === S.sf && o.teslim >= bug).sort((a, b) => a.teslim.localeCompare(b.teslim)) : null;
      const gun = t => new Date(t + 'T12:00:00').toLocaleDateString(tr, { weekday: 'short', day: 'numeric', month: 'long' });
      return `<div class="kart dd-sinif-oz"><b>${esc(S.sf)}</b><span>· ${LG.length} paylaşım</span>${OD_ ? `<small>${OD_.length ? `${OD_.length} açık ödev · en yakın teslim ${esc(gun(OD_[0].teslim))}` : 'Açık ödev yok'}</small>` : ''}</div>`; };
    const IK = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;   // K-716bp: tek renk düzen
    kok.innerHTML = `<div class="rv-bas dd-ust"><div><h1 style="margin:0">Atlas Sınıf</h1><div class="soluk kucuk dd-bilgi">Öğrencilere duyuru, dosya, video, test gönderin. Öğrenci kendi panelinde görür; kim açtı, ne sordu burada.</div></div>
</div>
      <div class="dd-arac ${idare() ? 'uc' : ''}"><button class="dd-kare dd-yeni" id="ddYeni"${S.url ? '' : ' disabled'}><i>${IK('<path d="M12 5v14M5 12h14"/>')}</i><span>Yeni paylaşım<small>Duyuru, dosya, video, test</small></span></button>
        <button class="dd-kare" id="ddKisayol" title="iPhone kısayolu"><i>${IK('<rect x="7" y="2.8" width="10" height="18.4" rx="2.4" fill="currentColor" fill-opacity=".18"/><rect x="7" y="2.8" width="10" height="18.4" rx="2.4"/><path d="M11 18h2"/>')}</i><span>iPhone<small>Kısayoldan dosya gönder</small></span></button>
        ${idare() ? `<button class="dd-kare" id="ddAyar" title="Depolama ve ayarlar"><i>${IK('<circle cx="12" cy="12" r="3" fill="currentColor" fill-opacity=".18"/><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1Z"/>')}</i><span>Ayarlar<small>Depolama</small></span></button>` : ''}</div>
      ${S.url ? '' : `<div class="kart dd-kurulum"><b>Drive bağlantısı henüz kurulmadı.</b><div class="soluk kucuk">${C.rol === 'bas' ? 'Depolama · Ayarlar\'dan Atlas Drive köprüsünün adresini girin.' : 'Kurulum <span class="kurucu-yazi">KURUCU</span> tarafından yapılacak.'}</div></div>`}
      ${L.length > 1 && SZ.length > 2 ? `<div class="dd-suzgec">${SZ.map(([k, ad, n]) => `<button class="dd-sz ${(S.tf || '') === k ? 'secili' : ''}" data-tf="${k}">${ad} <small>${n}</small></button>`).join('')}</div>` : ''}
      ${SN.length && L.length ? `<div class="dd-sinif-bas">Sınıflarım</div><div class="dd-suzgec dd-sinifs">${[['', 'Tümü', LT.length], ...SN.map(x => [x, x, LT.filter(d => ddSiniflar(d).includes(x)).length])].map(([k, ad, n]) => `<button class="dd-sz ${(S.sf || '') === k ? 'secili' : ''}" data-sf="${esc(k)}">${esc(ad)} <small>${n}</small></button>`).join('')}</div>${sinifOzet()}` : ''}
      <div class="dd-liste">${L.length ? (LG.length ? '' : `<div class="kart soluk" style="text-align:center">${esc(S.sf)} sınıfına bu türde paylaşım yok.</div>`) + '' : `<div class="kart soluk" style="text-align:center">Henüz paylaşım yok. Kendi gönderdikleriniz ve zümrenizin paylaştıkları burada görünür.</div>`}<div class="tk">${tkCiz(LG, zumKume, SN)}</div></div>`;
    odYukle(); tkSinavYukle();
    kok.onclick = ev => {
      const to = ev.target.closest('[data-tkod]'); if (to) { S.acikOd = S.acikOd === +to.dataset.tkod ? null : +to.dataset.tkod; listeCiz(); return; }
      const th = ev.target.closest('[data-tkhat]'); if (th) { tkHatirlat(th); return; }
      const tv = ev.target.closest('[data-tkver]'); if (tv) { C.odevVer(S.sf || '', '', tv.dataset.tkver, () => { S.OD = null; if (S.ekran === 'liste' && kok.isConnected) listeCiz(); }); return; }
      if (ev.target.closest('[data-tkdaha]')) { S.tkSinir = (S.tkSinir || 12) + 12; listeCiz(); return; }
      const tf = ev.target.closest('[data-tf]'); if (tf) { S.tf = tf.dataset.tf; listeCiz(); return; }
      const sf = ev.target.closest('[data-sf]'); if (sf) { S.sf = sf.dataset.sf; try { localStorage.setItem('atlasDdSinif:' + C.eposta, S.sf); } catch (e) {} listeCiz(); return; }
      const sk = ev.target.closest('[data-sekme]'); if (sk) { S.sekme = sk.dataset.sekme; listeCiz(); return; }
      const oa = ev.target.closest('[data-ddodev]'); if (oa) { ev.preventDefault(); ev.stopPropagation(); const d = S.L.find(x => x.id === oa.dataset.ddodev); if (d) odevAta(d); return; }
      const r = ev.target.closest('[data-dd]'); if (r) { const d = S.L.find(x => x.id === r.dataset.dd); if (!d) return;
        if (r.dataset.zum) { S.T = yeniTaslak(); Object.assign(S.T, { baslik: d.baslik, ders: d.ders, aciklama: d.aciklama || '', mevcut: d.dosyalar || [], linkler: (d.linkler && d.linkler.length ? d.linkler : d.link ? [d.link] : []).slice(), ses: d.ses, sinav: d.sinav, cevapMevcut: d.cevap, test: d.test ? d.test.anahtar : '', kaynak: d.id }); S.ekran = 'yeni'; ciz(); return; }
        S.sec = d.id; S.tsinif = S.sf && ddSiniflar(d).includes(S.sf) ? S.sf : ''; S.ekran = 'takip'; ciz(); return; }
      const b = ev.target.closest('button'); const id = b && b.id;   // K-716br: simgeye/yazıya dokunulsa da düğme çalışsın
      if (id === 'ddYeni' && !b.disabled) { S.T = yeniTaslak(); S.ekran = 'yeni'; ciz(); }
      if (id === 'ddAyar') { S.ekran = 'ayar'; ciz(); }
      if (id === 'ddKisayol') { S.ekran = 'kisayol'; ciz(); }
    };
  }

  // ---------------------------------------------------------------- gönder
  function yeniTaslak() { return { baslik: '', ders: S.dersler[0] || '', aciklama: '', siniflar: [], ogrenciler: [], dosyalar: [], mevcut: [], linkler: [], testAcik: false, sinav: null, gorunme: '', cevap: null, cevapMevcut: null, cevapAcilis: 'sinav', cevapZaman: '', test: '', ses: null, sesBlob: null, ayar: varsayilan(), zumre: varsayilan().zumre, acik: false }; }
  function yeniCiz() {
    const T = S.T, O = C.ogrenciler(), tum = [...new Set(O.map(o => o.sinif))].sort(sinifSira), benim = S.siniflarim.filter(s => tum.includes(s)), diger = tum.filter(s => !benim.includes(s));
    const n = T.ogrenciler.length || O.filter(o => T.siniflar.includes(o.sinif)).length;
    const cip = (s) => `<button class="cip ${T.siniflar.includes(s) ? 'secili' : ''}" data-sinif="${esc(s)}">${esc(s)}</button>`;
    const isaret = (k, ad, alt) => `<label class="dd-isaret"><input type="checkbox" data-ayar="${k}" ${(k === 'zumre' ? T.zumre : T.ayar[k]) ? 'checked' : ''}><span><b>${ad}</b>${alt ? `<small>${alt}</small>` : ''}</span></label>`;
    const dosyalar = [...T.linkler.map((l, i) => `<div class="dd-dosya"><span>🔗 ${esc(l)}</span><small>${ytId(l) ? 'YouTube videosu' : 'link'}</small><button class="bag" data-linksil="${i}">Kaldır</button></div>`),
      ...T.mevcut.map((f, i) => `<div class="dd-dosya"><span>${esc(f.ad)}</span><small>${f.url ? 'test' : f.boyut ? boyutYaz(f.boyut) : 'zümreden'}</small><button class="bag" data-mevcutsil="${i}">Kaldır</button></div>`),
      ...T.dosyalar.map((f, i) => `<div class="dd-dosya"><span>${esc(f.name)}</span><small>${boyutYaz(f.size)}</small><button class="bag" data-dosyasil="${i}">Kaldır</button></div>`)].join('');
    const ogrSec = T.ogrSecAcik ? `<div class="dd-ogrsec">${T.siniflar.length ? O.filter(o => T.siniflar.includes(o.sinif)).map(o => `<label><input type="checkbox" data-ogr="${esc(o.no)}" ${T.ogrenciler.includes(String(o.no)) ? 'checked' : ''}>${esc(o.sinif)} · ${esc(o.no)} ${esc(C.baslik(o.ad))}</label>`).join('') : '<span class="soluk kucuk">Önce sınıf seçin.</span>'}</div>` : '';
    kok.innerHTML = `<div class="sinav-ust" style="margin-top:0"><button class="ikincil" id="ddGeri"><ok-s class=t></ok-s> Atlas Sınıf</button>${T.kaynak ? '<span class="neon-tabela">Zümreden</span>' : ''}${T.kisayol ? '<span class="neon-tabela">iPhone\'dan geldi</span>' : ''}</div>
      <div class="dd-gonder">
        <div class="kart dd-form">
          <label class="dd-alan"><span>Başlık</span><input id="ddBaslik" maxlength="160" value="${esc(T.baslik)}" placeholder="Ör. Parabol çalışma kâğıdı · Veli toplantısı"></label>
          <label class="dd-alan"><span>Ders</span><input id="ddDers" maxlength="80" list="ddDersler" placeholder="Ör. Matematik · boş kalırsa Genel" value="${esc(T.ders)}"><datalist id="ddDersler">${S.dersler.map(d => `<option value="${esc(d)}">`).join('')}</datalist></label>
          <div class="dd-alan"><span>Sınıflar${T.siniflar.length ? ` <small class="soluk">· ${T.siniflar.length} sınıf seçili</small>` : ''}</span>
            <div class="dd-hizli">${benim.length ? `<button class="cip ${benim.every(x => T.siniflar.includes(x)) ? 'secili' : ''}" data-grup="benim">Derslerime girdiğim sınıflar</button>` : ''}<button class="cip ${tum.length && tum.every(x => T.siniflar.includes(x)) ? 'secili' : ''}" data-grup="hepsi">Bütün okul</button>${T.siniflar.length ? '<button class="bag" data-grup="temizle">Seçimi temizle</button>' : ''}</div>
            <div class="dd-seviyeler">${[...new Set(tum.map(x => x.split('-')[0]))].map(v => { const L = tum.filter(x => x.split('-')[0] === v), hep = L.every(x => T.siniflar.includes(x));
              return `<div class="dd-seviye" style="--sv:${SV_RENK[v] || '#9fb3cf'}"><div class="dd-sv-bas"><b>${esc(v)}. sınıflar</b><button class="dd-sv-tum ${hep ? 'secili' : ''}" data-grup="sv:${esc(v)}">${hep ? '✓ Tümü seçili' : 'Tümünü seç'}</button></div>
                <div class="dd-sv-cip">${L.map(x => `<button class="dd-scip ${T.siniflar.includes(x) ? 'secili' : ''}${benim.includes(x) ? ' benim' : ''}" data-sinif="${esc(x)}">${esc(x)}</button>`).join('')}</div></div>`; }).join('')}</div></div>
          <label class="dd-alan"><span>Yazı</span><textarea id="ddNot" rows="4" maxlength="2000" placeholder="Duyurunuz ya da öğrencilere notunuz. Yalnız yazı gönderirseniz duyuru olur.">${esc(T.aciklama)}</textarea></label>
          <div class="dd-alan"><span>Ekler <small class="soluk">· isteğe bağlı, istediğiniz kadar</small></span>
            <div class="dd-birak" id="ddBirak"><b>Dosya ya da kısa video ekleyin</b><small>PDF, resim, Word, PowerPoint, video · her biri en çok 25 MB · resimler ve taranmış büyük PDF'ler kendiliğinden küçülür</small>
              <div class="dugmeler" style="margin:4px 0 0;justify-content:center"><button class="ikincil" id="ddSec">Dosya / video seç</button><button class="ikincil" id="ddTestAc">Testlerden seç</button></div>
              <input type="file" id="ddDosya" multiple accept=".pdf,image/*,video/*,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt" style="display:none"></div>
            ${T.testAcik ? `<div id="ddTestler" class="dd-testler"><span class="soluk kucuk">Testler yükleniyor…</span></div>` : ''}
            <div class="dd-ikili"><input id="ddLink" type="url" placeholder="Link ekle: YouTube, EBA, site (https://…)"><button class="ikincil" id="ddLinkEkle" style="flex:0 0 auto">+ Link</button></div>
            <div class="dd-dosyalar">${dosyalar}</div>${T.ayar.tahta && [...T.mevcut, ...T.dosyalar].some(f => !pdfMi(f)) ? '<small class="soluk">PDF olmayan ekler tahtadaki Kuş\'a gitmez, öğrencilere gider.</small>' : ''}</div>
          <details class="dd-fazla" ${T.acik ? 'open' : ''} id="ddFazla"><summary>Daha fazla seçenek</summary>
            <div class="dd-fgrup"><b>Kime</b>
              <label class="dd-isaret"><input type="checkbox" id="ddOgrSec" ${T.ogrSecAcik ? 'checked' : ''}><span><b>Yalnız seçili öğrencilere</b><small>${T.ogrenciler.length ? T.ogrenciler.length + ' öğrenci seçildi' : 'Seçilen sınıflardan öğrenci işaretleyin'}</small></span></label>${ogrSec}</div>
            <div class="dd-fgrup"><b>Sınav konusuna bağla</b>
              <div class="dd-ikili"><select id="ddSinav"><option value="">Bağlama</option>${SINAVLAR.map(([k, a]) => `<option value="${k}" ${T.sinav && (T.sinav.donem + '|' + T.sinav.no) === k ? 'selected' : ''}>${a}</option>`).join('')}</select>
              <input id="ddKonu" maxlength="120" placeholder="Konu (ör. İkinci dereceden fonksiyonlar)" value="${esc((T.sinav && T.sinav.konu) || '')}"></div>
              <small class="soluk">Öğrenci dosyayı Sınavlarım'da o sınavın altında görür; sınava 3 gün kala ana ekranında öne çıkar.</small></div>
            <div class="dd-fgrup"><b>Ne zaman görünsün</b><div class="dd-ikili"><select id="ddGorunme"><option value="">Hemen</option><option value="z" ${T.gorunme ? 'selected' : ''}>Şu saatte</option></select><input type="datetime-local" id="ddGorZaman" value="${esc(T.gorunme)}" ${T.gorunme ? '' : 'disabled'}></div></div>
            <div class="dd-fgrup"><b>Kilitli ek (ör. cevap anahtarı)</b>
              ${T.cevap ? `<div class="dd-dosya"><span>${esc(T.cevap.name)}</span><small>${boyutYaz(T.cevap.size)}</small><button class="bag" id="ddCevapSil">Kaldır</button></div>` : T.cevapMevcut ? `<div class="dd-dosya"><span>${esc(T.cevapMevcut.ad)}</span><small>zümreden</small><button class="bag" id="ddCevapSil">Kaldır</button></div>` : '<button class="ikincil" id="ddCevapSec">Dosya seç</button>'}<input type="file" id="ddCevap" accept=".pdf,image/*" style="display:none">
              <div class="dd-ikili"><select id="ddCevapAc"><option value="sinav" ${T.cevapAcilis === 'sinav' ? 'selected' : ''}>Sınav günü okul çıkışında açılsın (takvimden)</option><option value="z" ${T.cevapAcilis === 'z' ? 'selected' : ''}>Şu saatte açılsın</option></select><input type="datetime-local" id="ddCevapZaman" value="${esc(T.cevapZaman)}" ${T.cevapAcilis === 'z' ? '' : 'disabled'}></div></div>
            <div class="dd-fgrup"><b>Atlas testi olarak gönder</b><input id="ddAnahtar" maxlength="200" placeholder="Cevap anahtarı: ABCDA BCDEA …" value="${esc(T.test)}"><small class="soluk">Öğrenci şıklarını panelde işaretler; doğru / yanlış ve soru soru analiz anında gelir. Anahtar öğrenciye gönderdikten sonra gösterilir.</small></div>
            <div class="dd-fgrup"><b>Sesli açıklama</b><div class="dugmeler" style="margin:0" id="ddSes">${sesDugmeler()}</div></div>
            <div class="dd-fgrup"><b>Öğrenci ne yapabilsin</b>
              ${isaret('soru', 'Bana soru sorabilsin', 'Yalnız siz görürsünüz; bir cevabı adsız olarak sınıfa açabilirsiniz')}
              ${isaret('tepki', 'Anladım / Tekrar anlatılsın düğmeleri')}
              ${isaret('calistim', 'Çalıştım işareti', 'Çalışma haritasına ve rehberliğe yansır')}
              ${isaret('tahta', 'Tahtada Kuş\'a koy', 'PDF, sınıfın tahtasında kuşa dokununca açılan listede durur. Resim, Word ve video yalnız öğrencilere gider')}
              ${isaret('zumre', 'Zümreyle paylaş', 'Zümredeki öğretmenler kendi sınıflarına gönderebilir')}</div>
            <button class="bag" id="ddVars">Bu seçenekleri varsayılanım yap</button>
          </details>
          <div class="dugmeler" style="margin-top:14px"><span class="kucuk" id="ddBilgi" style="margin-right:auto"></span><button class="birincil" id="ddGonder" style="text-transform:none">Gönder${T.siniflar.length ? ` · ${T.ogrenciler.length ? '' : secimOzet(T.siniflar, tum) + ' · '}${n} öğrenci` : ''}</button></div>
        </div>
        <div class="dd-onizleme">${onizleme()}</div>
      </div>`;
    baglaYeni();
    if (T.testAcik) testleriCiz();
  }
  function onizleme() { const T = S.T; return `<span class="soluk kucuk">Öğrenci böyle görecek</span><div class="kart dd-okart"><div class="dd-oust"><span class="dd-yeni">YENİ</span><small>${esc(T.ders || 'Ders')} · ${T.gorunme ? esc(tarihYaz(T.gorunme)) : 'şimdi'}</small></div><b>${esc(T.baslik || 'Başlık')}</b>${T.aciklama ? `<p>${esc(T.aciklama)}</p>` : ''}${T.sinav && T.sinav.konu ? `<small class="turuncu">Sınavda çıkacak: ${esc(T.sinav.konu)}</small>` : ''}${T.test ? `<small class="neon">Atlas testi · ${T.test.replace(/[^A-E]/g, '').length} soru</small>` : ''}${T.ses || T.sesBlob ? '<small class="soluk">▶ Sesli açıklama</small>' : ''}</div>`; }
  function sesDugmeler() { const T = S.T; if (T && T.kayit) return '<button class="tehlike" id="ddSesDur">■ Durdur</button><span class="soluk kucuk" id="ddSesSure">Kaydediliyor…</span>';
    if (T && (T.sesBlob || T.ses)) return `<button class="ikincil" id="ddSesDinle">▶ Dinle</button><button class="bag" id="ddSesSil">Sil</button><span class="soluk kucuk">${T.sesBlob ? Math.round(T.sesSure || 0) + ' sn' : 'zümreden'}</span>`;
    return '<button class="ikincil" id="ddSesKaydet">● Kaydet (en çok 90 sn)</button>'; }
  async function testleriCiz() {
    const el = $('#ddTestler'); if (!el) return; const T = S.T;
    const { data } = await C.sb.from('umal_testler').select('id,ad,sinif,brans,hazirlayan,eposta,soru_sayisi,yol').order('olusturma', { ascending: false }).limit(200);
    const L = (data || []); if (!L.length) { el.innerHTML = '<span class="soluk kucuk">Testlerde kayıt yok. Test Hazırla\'dan test hazırlayın.</span>'; return; }
    el.innerHTML = L.map(r => `<button class="dd-test" data-test="${r.id}"><b>${esc(r.ad)}</b><small>${esc([r.sinif, r.brans, r.soru_sayisi ? r.soru_sayisi + ' soru' : '', r.eposta === C.eposta ? 'benim' : r.hazirlayan].filter(Boolean).join(' · '))}</small></button>`).join('');
    el.onclick = ev => { const b = ev.target.closest('[data-test]'); if (!b) return; const r = L.find(x => x.id === b.dataset.test);
      oku(); T.mevcut.push({ url: `${C.URL_}/storage/v1/object/public/umal-testler/${encodeURIComponent(r.yol)}`, ad: r.ad + '.pdf', mime: 'application/pdf' }); if (!T.baslik) T.baslik = r.ad; if (!T.ders && r.brans) T.ders = r.brans; T.testAcik = false; standartYaz(T); yeniCiz(); };
  }
  function oku() { const T = S.T; const g = id => $(id);
    if (g('#ddBaslik')) T.baslik = g('#ddBaslik').value; if (g('#ddDers')) T.ders = g('#ddDers').value; if (g('#ddNot')) T.aciklama = g('#ddNot').value;
    if (g('#ddFazla')) T.acik = g('#ddFazla').open;
    if (g('#ddSinav')) { const v = g('#ddSinav').value; T.sinav = v ? { donem: v.split('|')[0], no: v.split('|')[1], konu: g('#ddKonu').value.trim() } : null; }
    if (g('#ddGorunme')) T.gorunme = g('#ddGorunme').value === 'z' ? g('#ddGorZaman').value : '';
    if (g('#ddCevapAc')) { T.cevapAcilis = g('#ddCevapAc').value; T.cevapZaman = g('#ddCevapZaman').value; }
    if (g('#ddAnahtar')) T.test = g('#ddAnahtar').value.toUpperCase();
    kok.querySelectorAll('[data-ayar]').forEach(i => { if (i.dataset.ayar === 'zumre') T.zumre = i.checked; else T.ayar[i.dataset.ayar] = i.checked; });
  }
  function baglaYeni() {
    const T = S.T;
    kok.oninput = ev => { if (['ddBaslik', 'ddNot', 'ddDers', 'ddKonu', 'ddAnahtar'].includes(ev.target.id)) { oku(); const p = kok.querySelector('.dd-onizleme'); if (p) p.innerHTML = onizleme(); } };
    kok.onkeydown = ev => { if (ev.target.id === 'ddLink' && ev.key === 'Enter') { ev.preventDefault(); const b = $('#ddLinkEkle'); if (b) b.click(); } };
    kok.onchange = ev => { const t = ev.target;
      if (t.id === 'ddDosya') { oku(); [...t.files].forEach(f => { if (f.size > 25 * 1048576) C.uyar(f.name + ' 25 MB\'tan büyük, eklenmedi.'); else T.dosyalar.push(f); }); if (!T.baslik && !T.aciklama.trim() && T.dosyalar[0]) T.baslik = T.dosyalar[0].name.replace(/\.\w+$/, '').replace(/[-_]+/g, ' '); standartYaz(T); yeniCiz(); return; }
      if (t.id === 'ddCevap') { if (t.files[0]) T.cevap = t.files[0]; oku(); yeniCiz(); return; }
      if (t.id === 'ddGorunme') { $('#ddGorZaman').disabled = t.value !== 'z'; }
      if (t.id === 'ddCevapAc') { $('#ddCevapZaman').disabled = t.value !== 'z'; }
      if (t.id === 'ddOgrSec') { oku(); T.ogrSecAcik = t.checked; if (!t.checked) T.ogrenciler = []; yeniCiz(); return; }
      if (t.dataset.ogr) { const no = t.dataset.ogr; T.ogrenciler = t.checked ? [...new Set([...T.ogrenciler, no])] : T.ogrenciler.filter(x => x !== no); oku(); const b = $('#ddGonder'); if (b) b.textContent = `Gönder · ${T.ogrenciler.length} öğrenci`; return; }
      oku(); };
    const birak = $('#ddBirak'); if (birak) { birak.ondragover = e => { e.preventDefault(); birak.classList.add('ustte'); }; birak.ondragleave = () => birak.classList.remove('ustte');
      birak.ondrop = e => { e.preventDefault(); birak.classList.remove('ustte'); oku(); [...e.dataTransfer.files].forEach(f => { if (f.size <= 25 * 1048576) T.dosyalar.push(f); }); if (!T.baslik && !T.aciklama.trim() && T.dosyalar[0]) T.baslik = T.dosyalar[0].name.replace(/\.\w+$/, '').replace(/[-_]+/g, ' '); standartYaz(T); yeniCiz(); }; }
    kok.onclick = async ev => { const t = ev.target, b = t.closest('button'); if (!b) return;
      if (b.id === 'ddGeri') { if ((T.dosyalar.length || T.baslik) && !await C.onayla('Gönderilmemiş dosya silinsin mi?')) return; S.ekran = 'liste'; ciz(); return; }
      if (b.id === 'ddTestAc') { oku(); T.testAcik = !T.testAcik; yeniCiz(); return; }
      if (b.id === 'ddLinkEkle') { oku(); let l = $('#ddLink').value.trim(); if (l && !/^https?:\/\//i.test(l)) l = 'https://' + l; if (!/^https?:\/\/\S+\.\S+/.test(l)) { C.uyar('Geçerli bir link yazın.'); return; } T.linkler.push(l); yeniCiz(); return; }
      if (b.dataset.linksil != null) { oku(); T.linkler.splice(+b.dataset.linksil, 1); yeniCiz(); return; }
      if (b.dataset.grup) { oku(); const g = b.dataset.grup, tum_ = [...new Set(C.ogrenciler().map(o => o.sinif))].sort(sinifSira);
        const L = g === 'hepsi' ? tum_ : g === 'benim' ? S.siniflarim.filter(x => tum_.includes(x)) : g.startsWith('sv:') ? tum_.filter(x => x.split('-')[0] === g.slice(3)) : [];
        if (g === 'temizle') T.siniflar = []; else if (L.length && L.every(x => T.siniflar.includes(x))) T.siniflar = T.siniflar.filter(x => !L.includes(x)); else T.siniflar = [...new Set([...T.siniflar, ...L])].sort(sinifSira);
        T.ogrenciler = T.ogrenciler.filter(no => C.ogrenciler().some(o => String(o.no) === no && T.siniflar.includes(o.sinif))); yeniCiz(); return; }
      if (b.dataset.sinif) { oku(); const s = b.dataset.sinif; T.siniflar = T.siniflar.includes(s) ? T.siniflar.filter(x => x !== s) : [...T.siniflar, s]; T.ogrenciler = T.ogrenciler.filter(no => C.ogrenciler().some(o => String(o.no) === no && T.siniflar.includes(o.sinif))); yeniCiz(); return; }
      if (b.id === 'ddSec') { $('#ddDosya').click(); return; }
      if (b.dataset.dosyasil != null) { oku(); T.dosyalar.splice(+b.dataset.dosyasil, 1); yeniCiz(); return; }
      if (b.dataset.mevcutsil != null) { oku(); T.mevcut.splice(+b.dataset.mevcutsil, 1); yeniCiz(); return; }
      if (b.id === 'ddCevapSec') { $('#ddCevap').click(); return; }
      if (b.id === 'ddCevapSil') { oku(); T.cevap = null; T.cevapMevcut = null; yeniCiz(); return; }
      if (b.id === 'ddVars') { oku(); try { localStorage.setItem(VARS_ANAH(), JSON.stringify(Object.assign({}, T.ayar, { zumre: T.zumre }))); } catch (e) {} b.textContent = 'Varsayılanınız kaydedildi ✓'; return; }
      if (b.id === 'ddSesKaydet') return sesBasla();
      if (b.id === 'ddSesDur') { if (T.kayit) T.kayit.stop(); return; }
      if (b.id === 'ddSesDinle') { const blob = T.sesBlob || await driveOku(T.ses.id).catch(() => null); if (blob) new Audio(URL.createObjectURL(blob)).play(); return; }
      if (b.id === 'ddSesSil') { T.sesBlob = null; T.ses = null; $('#ddSes').innerHTML = sesDugmeler(); return; }
      if (b.id === 'ddGonder') { oku(); gonder(); }
    };
  }
  async function sesBasla() {
    const T = S.T;
    try {
      const akis = await navigator.mediaDevices.getUserMedia({ audio: true });
      const tur = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || '';
      const r = new MediaRecorder(akis, tur ? { mimeType: tur, audioBitsPerSecond: 48000 } : undefined), par = [], bas = Date.now();
      r.ondataavailable = e => { if (e.data.size) par.push(e.data); };
      r.onstop = () => { akis.getTracks().forEach(t => t.stop()); clearInterval(T.sesSaat); T.kayit = null; T.sesBlob = new Blob(par, { type: (r.mimeType || 'audio/webm').split(';')[0] }); T.sesSure = (Date.now() - bas) / 1000; const el = $('#ddSes'); if (el) el.innerHTML = sesDugmeler(); };
      T.kayit = r; r.start(); $('#ddSes').innerHTML = sesDugmeler();
      T.sesSaat = setInterval(() => { const s = Math.round((Date.now() - bas) / 1000), el = $('#ddSesSure'); if (el) el.textContent = `Kaydediliyor · ${s} sn`; if (s >= 90 && T.kayit) T.kayit.stop(); }, 500);
    } catch (e) { C.uyar('Mikrofona erişilemedi: ' + C.hataYaz(e)); }
  }
  async function cevapAcilisi(T) {
    if (T.cevapAcilis === 'z') return T.cevapZaman ? new Date(T.cevapZaman).toISOString() : null;
    const tk = await C.takvimAl().catch(() => ({ sinavlar: [] })), k = C.dersAnahtar(T.ders), sv = new Set(T.siniflar.map(s => s.split('-')[0])), bugun = new Date().toISOString().slice(0, 10);
    const x = (tk.sinavlar || []).filter(s => s.tarih >= bugun && Object.entries(s.siniflar || {}).some(([v, ad]) => sv.has(v) && String(ad).split(/\s*\/\s*/).some(a => C.dersAnahtar(a) === k))).sort((a, b) => a.tarih.localeCompare(b.tarih))[0];
    return x ? new Date(x.tarih + 'T16:40:00').toISOString() : null;
  }
  async function gonder() {
    const T = S.T, bil = $('#ddBilgi'), hata = m => { bil.className = 'kucuk kirmizi'; bil.textContent = m; }, durum = m => { bil.className = 'kucuk soluk'; bil.textContent = m; };
    T.baslik = T.baslik.trim(); T.ders = T.ders.trim();
    { const l = ($('#ddLink') && $('#ddLink').value.trim()) || ''; if (l) { if (!/^https?:\/\/\S+\.\S+/i.test(l.startsWith('http') ? l : 'https://' + l)) return hata('Link kutusundaki adres geçersiz.'); T.linkler.push(l.startsWith('http') ? l : 'https://' + l); $('#ddLink').value = ''; } }
    if (!T.aciklama.trim() && !T.dosyalar.length && !T.mevcut.length && !T.linkler.length && !T.sesBlob && !T.ses) return hata('Bir yazı yazın ya da ek ekleyin.');
    if (!T.baslik) T.baslik = T.aciklama.trim().split('\n')[0].slice(0, 80) || (T.dosyalar[0] && T.dosyalar[0].name.replace(/\.\w+$/, '')) || '';
    if (!T.baslik) return hata('Başlık yazın.'); if (!T.ders) T.ders = 'Genel';
    if (!T.siniflar.length) return hata('En az bir sınıf seçin.');
    if (T.ogrSecAcik && !T.ogrenciler.length) return hata('Seçili öğrenci yok.');
    const anahtar = T.test.replace(/[^A-E]/g, '');
    if (T.test.trim() && anahtar.length < 2) return hata('Cevap anahtarı A–E harflerinden oluşmalı.');
    if (T.kayit) return hata('Önce ses kaydını durdurun.');
    const b = $('#ddGonder'); b.disabled = true;
    try {
      const dosyalar = T.mevcut.slice(), tahtaPdf = [], kusBlob = {};   // K-1101: tahtaya da gidecek PDF'ler (küçültülmüş hâli)
      for (let i = 0; i < T.dosyalar.length; i++) {
        let f = T.dosyalar[i]; durum(`${f.name} hazırlanıyor…`);
        f = f.type === 'application/pdf' ? await pdfKucult(f, durum) : /^video\//.test(f.type) ? f : await resimKucult(f);
        durum(`Yükleniyor ${i + 1}/${T.dosyalar.length} · ${f.name} (${boyutYaz(f.size)})`);
        dosyalar.push(await driveYukle(f, f.name, f.type));
        if (pdfMi(f)) kusBlob[dosyalar.length - 1] = f;
        if (f.type === 'application/pdf') tahtaPdf.push({ blob: f, ad: f.name || T.dosyalar[i].name });
      }
      let ses = T.ses || null; if (T.sesBlob) { durum('Sesli açıklama yükleniyor…'); const s = await driveYukle(T.sesBlob, 'aciklama.' + (T.sesBlob.type.includes('mp4') ? 'm4a' : 'webm'), T.sesBlob.type); ses = { id: s.id, mime: s.mime, sure: Math.round(T.sesSure || 0) }; }
      let cevap = null;
      if (T.cevap || T.cevapMevcut) { const acilis = await cevapAcilisi(T); if (T.cevapAcilis === 'sinav' && !acilis && !await C.onayla('Sınav takviminde bu dersin yaklaşan sınavı bulunamadı. Kilitli ek hemen açık olsun mu? (Hayır derseniz gönderilmez; saat seçebilirsiniz.)')) { b.disabled = false; durum(''); return; }
        if (T.cevap) { durum('Kilitli ek yükleniyor…'); const c = await driveYukle(await (T.cevap.type === 'application/pdf' ? pdfKucult(T.cevap, durum) : resimKucult(T.cevap)), T.cevap.name, T.cevap.type); cevap = { id: c.id, ad: c.ad, mime: c.mime, acilis }; }
        else cevap = Object.assign({}, T.cevapMevcut, { acilis }); }
      durum('Kaydediliyor…');
      const kayit = { yukleyen_ad: S.ad || null, ders: T.ders, baslik: T.baslik, aciklama: T.aciklama.trim() || null, tur: anahtar && dosyalar.length ? 'test' : dosyalar.length ? 'dosya' : T.linkler.length ? 'link' : 'duyuru', dosyalar, link: T.linkler[0] || null, linkler: T.linkler, ses, siniflar: T.siniflar, ogrenciler: T.ogrenciler,
        sinav: T.sinav, gorunme: T.gorunme ? new Date(T.gorunme).toISOString() : null, cevap, test: anahtar ? { anahtar, n: anahtar.length } : null, ayar: T.ayar, zumre: !!T.zumre, kaynak: T.kaynak || null };
      const { data, error } = await C.sb.from('umal_dd').insert(kayit).select().single(); if (error) throw error;
      let tahtaUyari = '';
      if (T.ayar.tahta && kusEksik(data).length) {   // 29 Aralık 2026: PDF'ler Kuş'a (Kuşa Gönder ile aynı yol)
        if (data.gorunme && new Date(data.gorunme) > new Date()) tahtaUyari = 'Görünme saati ileride olduğu için PDF şimdi Kuş\'a konmadı. Saati gelince paylaşımı açıp "Kuş\'a koy" düğmesine dokunun.';
        else { durum('Kuş\'a konuyor…'); tahtaUyari = await kusaKoy(data, kusBlob); }
      }
      if (BELGE_SERIDI && T.ayar.tahta && (T.siniflar || []).length) {   // K-1101: "Sınıf tahtasında da göster" → PDF'ler sınıf tahtasına "Belge" mesajı olarak
        for (const m of T.mevcut) if (/pdf/i.test(m.mime || '') || /\.pdf$/i.test(m.ad || '')) tahtaPdf.push({ id: m.id, ad: m.ad });   // iPhone kısayolundan / önceki paylaşımdan gelen PDF
        const kopruyle = new Set(kusKonan(data).filter(k => k.drive).map(k => k.i));   // köprüyle Kuş'a konan büyük PDF ayrıca şerit olarak yüklenmez (sunucu yükü)
        if (kopruyle.size) for (let n = tahtaPdf.length - 1; n >= 0; n--) if ([...kopruyle].some(i => data.dosyalar[i].id === tahtaPdf[n].id || kusBlob[i] === tahtaPdf[n].blob && tahtaPdf[n].blob)) tahtaPdf.splice(n, 1);
        if (tahtaPdf.length) { durum('Sınıf tahtasına gönderiliyor…'); tahtaUyari = [tahtaUyari, await tahtayaGonder(data.id, tahtaPdf)].filter(Boolean).join(' '); }
      }
      S.L.unshift(data); S.T = null; S.sec = data.id; S.ekran = 'takip'; S.sekme = 'ben'; ciz();
      if (tahtaUyari) C.uyar(tahtaUyari);
    } catch (e) { b.disabled = false; hata('Gönderilemedi: ' + C.hataYaz(e)); }
  }

  // ---------------------------------------------------------------- takip
  function takipCiz() {
    const d = S.L.find(x => x.id === S.sec); if (!d) { S.ekran = 'liste'; return ciz(); }
    const benim = d.yukleyen === C.eposta || idare(), H = hedefler(d), sinifL = [...new Set(H.map(o => o.sinif))].sort(sinifSira);
    const HS = S.tsinif ? H.filter(o => o.sinif === S.tsinif) : H, G = new Map(ogrOf(d.id).map(g => [String(g.no), g]));
    const acan = HS.filter(o => (G.get(String(o.no)) || {}).acti), acmayan = HS.filter(o => !(G.get(String(o.no)) || {}).acti);
    const say = f => HS.filter(o => f(G.get(String(o.no)) || {})).length;
    const durumOf = g => g.test_puan ? [`Test ${g.test_puan.d}/${g.test_puan.n}`, 'neon'] : g.tepki === 'tekrar' ? ['Tekrar', 'turuncu'] : g.calistim ? ['Çalıştım', 'neon'] : g.tepki === 'anladim' ? ['Anladım', 'neon'] : g.acti ? ['Açtı', 'soluk'] : g.hatirlat ? ['Hatırlatıldı', 'turuncu'] : ['Açmadı', 'turuncu'];
    const SO = soruOf(d.id).filter(s => !S.tsinif || s.sinif === S.tsinif), grup = new Map(); SO.forEach(s => { const k = s.soru_no ? 'Soru ' + s.soru_no : 'Genel'; (grup.get(k) || grup.set(k, []).get(k)).push(s); });
    const testler = d.test ? HS.map(o => G.get(String(o.no))).filter(g => g && g.test_cevap) : [];
    const soruAnaliz = d.test ? [...d.test.anahtar].map((a, i) => { const c = testler.filter(g => g.test_cevap[i] === a).length; return { i: i + 1, y: testler.length ? Math.round(c * 100 / testler.length) : 0 }; }) : [];
    const ort = testler.length ? (testler.reduce((s, g) => s + g.test_puan.d, 0) / testler.length).toFixed(1).replace('.', ',') : '–';
    const kilit = d.cevap ? (d.cevap.acilis && new Date(d.cevap.acilis) > new Date() ? `kilitli ek ${tarihYaz(d.cevap.acilis)} tarihinde açılacak` : 'kilitli ek açıldı') : '';
    kok.innerHTML = `<div class="sinav-ust" style="margin-top:0"><button class="ikincil" id="ddGeri"><ok-s class=t></ok-s> Atlas Sınıf</button><span class="soluk">${esc(d.ders)} · ${esc(tarihYaz(d.gorunme || d.olusturma))}${d.gorunme && new Date(d.gorunme) > new Date() ? ' · <b class="turuncu">henüz görünmüyor</b>' : ''}</span></div>
      <div class="rv-bas dd-ust"><div><h1 style="margin:0">${esc(d.baslik)}</h1><div class="soluk kucuk">${esc(kim(d))}${d.sinav && d.sinav.konu ? ' · sınav konusu: ' + esc(d.sinav.konu) : ''}${kilit ? ' · ' + esc(kilit) : ''}${d.zumre ? ' · zümreyle paylaşıldı' : ''}${kusKonan(d).length ? ' · Kuş\'ta' : BELGE_SERIDI && d.ayar && d.ayar.tahta ? ' · tahtada' : ''}</div></div>
        <div class="dugmeler" style="margin:0">${(d.dosyalar || []).map((f, i) => `<button class="ikincil" data-ac="${i}">Aç${d.dosyalar.length > 1 ? ' ' + (i + 1) : ''}</button>`).join('')}${(d.linkler && d.linkler.length ? d.linkler : d.link ? [d.link] : []).map((l, i, A) => `<a class="ikincil" href="${esc(l)}" target="_blank" rel="noopener">${ytId(l) ? 'Video' : 'Link'}${A.length > 1 ? ' ' + (i + 1) : ''}</a>`).join('')}${d.ses ? '<button class="ikincil" id="ddSesDinle">▶ Sesli açıklama</button>' : ''}${d.yukleyen === C.eposta && kusEksik(d).length ? '<button class="ikincil" id="ddKus">Kuş\'a koy</button>' : ''}${benim ? '<button class="tehlike" id="ddSil">Sil</button>' : ''}</div></div>
      ${d.aciklama ? `<div class="kart soluk" style="white-space:pre-line">${esc(d.aciklama)}</div>` : ''}
      ${sinifL.length > 1 ? `<div class="cipler"><button class="cip ${!S.tsinif ? 'secili' : ''}" data-ts="">Hepsi</button>${sinifL.map(s => `<button class="cip ${S.tsinif === s ? 'secili' : ''}" data-ts="${esc(s)}">${esc(s)}</button>`).join('')}</div>` : ''}
      <div class="dd-sayilar"><div><small>${d.tur === 'duyuru' ? 'Okudu' : 'Açtı'}</small><b>${acan.length}<span>/ ${HS.length}</span></b></div>${d.ayar && d.ayar.tepki === false ? '' : `<div><small>Anladım</small><b>${say(g => g.tepki === 'anladim')}</b></div><div class="${say(g => g.tepki === 'tekrar') ? 'uyari' : ''}"><small>Tekrar anlatılsın</small><b>${say(g => g.tepki === 'tekrar')}</b></div>`}${d.ayar && d.ayar.calistim === false ? '' : `<div><small>Çalıştım</small><b>${say(g => g.calistim)}</b></div>`}${d.test ? `<div><small>Test · ortalama doğru</small><b>${ort}<span>/ ${d.test.n} · ${testler.length} kişi</span></b></div>` : ''}</div>
      ${d.test && testler.length ? `<div class="kart"><h2 style="margin-top:0">Soru soru doğru oranı</h2><div class="dd-analiz">${soruAnaliz.map(x => `<div title="Soru ${x.i}: %${x.y}"><i style="height:${Math.max(4, x.y)}%;background:${x.y < 50 ? 'var(--turuncu)' : 'var(--neon)'}"></i><small>${x.i}</small></div>`).join('')}</div><div class="soluk kucuk">Turuncu sütunlar: sınıfın yarısından azının doğru yaptığı sorular.</div></div>` : ''}
      <div class="dd-takip">
        <div class="kart"><div class="dd-kbas"><h2 style="margin:0">Öğrenciler</h2>${benim && acmayan.length ? `<button class="ikincil" id="ddHatirlat">Açmayan ${acmayan.length} kişiye hatırlat</button>` : ''}</div>
          ${(() => { const SN = [...new Set(HS.map(o => o.sinif))].sort(sinifSira), tek = SN.length === 1;
            return SN.map(sn => { const L = HS.filter(o => o.sinif === sn).sort((x, y) => (+x.no) - (+y.no)), ac_ = L.filter(o => (G.get(String(o.no)) || {}).acti).length;
              return `<details class="dd-sgrp" style="--sv:${SV_RENK[sn.split('-')[0]] || '#9fb3cf'}"${tek || S.acikSn === sn ? ' open' : ''} data-sn="${esc(sn)}"><summary><b>${esc(sn)}</b><span>${ac_}/${L.length} ${d.tur === 'duyuru' ? 'okudu' : 'açtı'}</span><i style="width:${L.length ? Math.round(ac_ * 100 / L.length) : 0}%"></i></summary>
                <div class="dd-ogrler">${L.map(o => { const g = G.get(String(o.no)) || {}, [m, r] = durumOf(g); return `<div class="dd-ogr"><span>${esc(o.no)}</span><b>${esc(C.baslik(o.ad))}</b><em class="${r}">${m}</em></div>`; }).join('')}</div></details>`; }).join(''); })()}</div>
        ${d.ayar && d.ayar.soru === false ? '' : `<div class="kart dd-sorular"><h2 style="margin-top:0">Sorular <small class="soluk">· yalnız siz görürsünüz</small></h2>
          ${grup.size ? [...grup.entries()].map(([k, L]) => `<div class="dd-sgrup"><div class="dd-sbas"><b>${esc(k)}</b>${L.length > 1 ? `<span class="turuncu">${L.length} kişi sordu · derste anlatmaya değer</span>` : ''}</div>
            ${L.map(s => `<div class="dd-soru" data-soru="${s.id}"><div class="soluk kucuk">${esc(s.sinif)} · ${esc(C.baslik(s.ad || s.no))} · ${esc(tarihYaz(s.olusturma))}</div><div>${esc(s.metin)}</div>
              ${s.cevap ? `<div class="dd-cevap">${esc(s.cevap)}</div>` : ''}
              ${benim ? `<div class="dd-cyaz"><textarea rows="2" maxlength="2000" placeholder="${s.cevap ? 'Cevabı değiştirin' : 'Cevap yazın…'}" data-cevap="${s.id}">${esc(s.cevap || '')}</textarea>
                <label class="kucuk"><input type="checkbox" data-sinifa="${s.id}" ${s.sinifa ? 'checked' : ''}> Cevabı adsız olarak sınıfa göster</label><button class="ikincil" data-ckaydet="${s.id}">Gönder</button></div>` : ''}</div>`).join('')}</div>`).join('') : '<div class="soluk kucuk">Henüz soru yok.</div>'}</div>`}
      </div>`;
    kok.onclick = async ev => { const b = ev.target.closest('button'); if (!b) return;
      if (b.id === 'ddGeri') { S.ekran = 'liste'; ciz(); return; }
      if (b.dataset.ts != null) { S.tsinif = b.dataset.ts; takipCiz(); return; }
      if (b.dataset.ac != null) return dosyaAc(d.dosyalar[+b.dataset.ac]);
      if (b.id === 'ddSesDinle') { try { new Audio(URL.createObjectURL(await driveOku(d.ses.id))).play(); } catch (e) { C.uyar('Ses açılamadı: ' + C.hataYaz(e)); } return; }
      if (b.id === 'ddHatirlat') { b.disabled = true; const { error } = await C.sb.rpc('umal_dd_hatirlat', { p_id: d.id, p_nolar: acmayan.map(o => String(o.no)) }); if (error) { b.disabled = false; return C.uyar(C.hataYaz(error)); }
        const t = new Date().toISOString(); acmayan.forEach(o => { const g = S.OG.find(x => x.dosya === d.id && String(x.no) === String(o.no)); if (g) g.hatirlat = t; else S.OG.push({ dosya: d.id, no: String(o.no), sinif: o.sinif, hatirlat: t }); }); b.textContent = 'Hatırlatıldı ✓'; return; }
      if (b.dataset.ckaydet) { const id = b.dataset.ckaydet, ta = kok.querySelector(`[data-cevap="${id}"]`), cb = kok.querySelector(`[data-sinifa="${id}"]`), cevap = ta.value.trim();
        b.disabled = true; const { error } = await C.sb.from('umal_dd_soru').update({ cevap: cevap || null, sinifa: !!cb.checked, cevaplayan: C.eposta, cevap_zaman: new Date().toISOString() }).eq('id', id); b.disabled = false;
        if (error) return C.uyar(C.hataYaz(error)); const s = S.SO.find(x => x.id === id); Object.assign(s, { cevap: cevap || null, sinifa: !!cb.checked }); takipCiz(); return; }
      if (b.id === 'ddKus') { b.disabled = true; b.textContent = 'Kuş\'a konuyor…'; const V = [...new Set(kusEksik(d).map(e => e.s))], u = await kusaKoy(d); if (S.ekran === 'takip' && S.sec === d.id && kok.isConnected) takipCiz();
        C.uyar(u || `Kuş'a kondu. Birkaç dakika içinde ${V.map(v => v + '.').join(', ')} sınıf tahtalarında görünür.`); return; }
      if (b.id === 'ddSil') { if (!await C.onayla(`"${d.baslik}" silinsin mi? Öğrencilerin panelinden de kalkar; Drive'daki dosyası çöp kutusuna gider.${kusKonan(d).length ? ' Tahtalardaki Kuş\'tan da kalkar.' : ''}`)) return;
        const idler = [...(d.dosyalar || []).filter(f => f.id).map(f => f.id), d.ses && d.ses.id, d.cevap && d.cevap.id].filter(Boolean);
        const baskasi = S.L.some(x => x.id !== d.id && [...(x.dosyalar || []).map(f => f.id), x.ses && x.ses.id, x.cevap && x.cevap.id].some(i => idler.includes(i)));
        const { error } = await C.sb.from('umal_dd').delete().eq('id', d.id); if (error) return C.uyar(C.hataYaz(error));
        const kh = await kustanSil(kusKonan(d));
        if (!baskasi) for (const id of idler) { try { await kopru({ op: 'sil', id }); } catch (e) {} }
        S.L = S.L.filter(x => x.id !== d.id); S.ekran = 'liste'; ciz();
        if (kh) C.uyar('Paylaşım silindi, ama Kuş\'taki kopyası kaldı. Gönderen öğretmen, Kuşa Gönder ekranındaki "Gönderdiklerim" listesinden silebilir.'); }
    };
  }

  // ---------------------------------------------------------------- ayarlar / depolama (idare)
  async function ayarCiz() {
    const eski = S.L.filter(d => new Date(d.olusturma) < new Date(Date.now() - 150 * 864e5));
    kok.innerHTML = `<div class="sinav-ust" style="margin-top:0"><button class="ikincil" id="ddGeri"><ok-s class=t></ok-s> Atlas Sınıf</button></div><h1>Depolama · Ayarlar</h1>
      <div class="kart"><h2 style="margin-top:0">Drive doluluğu</h2><div id="ddKota" class="soluk">${S.url ? 'Okunuyor…' : 'Bağlantı yok.'}</div></div>
      <div class="kart"><h2 style="margin-top:0">Eski dosyalar (5 aydan eski)</h2>${eski.length ? `<div class="soluk kucuk">${eski.length} dosya. Silinince öğrencilerin panelinden kalkar, Drive'da çöp kutusuna gider.</div><div class="dd-liste" style="margin-top:8px">${eski.slice(0, 60).map(d => `<label class="dd-eski"><input type="checkbox" data-eski="${d.id}"> ${esc(d.baslik)} <small class="soluk">· ${esc(d.ders)} · ${esc(kim(d))} · ${esc(new Date(d.olusturma).toLocaleDateString(tr))}</small></label>`).join('')}</div><div class="dugmeler"><button class="tehlike" id="ddEskiSil">Seçilenleri sil</button></div>` : '<div class="soluk kucuk">Eski dosya yok.</div>'}</div>
      ${C.rol === 'bas' ? `<div class="kart"><h2 style="margin-top:0">Atlas Drive köprüsü</h2><div class="soluk kucuk">Atlas'ın Google hesabında yayınlanan Apps Script web uygulamasının adresi (…/exec).</div>
        <div class="dd-ikili" style="margin-top:8px"><input id="ddUrl" placeholder="https://script.google.com/macros/s/…/exec" value="${esc(S.url)}"><button class="birincil" id="ddUrlKaydet">Kaydet ve dene</button></div><div class="kucuk" id="ddUrlBilgi" style="margin-top:6px"></div></div>` : ''}`;
    kok.onclick = async ev => { const b = ev.target.closest('button'); if (!b) return;
      if (b.id === 'ddGeri') { S.ekran = 'liste'; ciz(); return; }
      if (b.id === 'ddUrlKaydet') { const u = $('#ddUrl').value.trim(), bil = $('#ddUrlBilgi'); bil.className = 'kucuk soluk'; bil.textContent = 'Deneniyor…';
        try { if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(u)) throw new Error('Adres https://script.google.com/macros/s/…/exec biçiminde olmalı');
          const j = await (await fetch(u)).json(); if (!j.ok || j.atlas !== 'ders-dosyalari') throw new Error('Bu adres Atlas Drive köprüsü değil');
          const { error } = await C.sb.from('umal_ayarlar').upsert({ anahtar: 'dd_drive_url', deger: u }, { onConflict: 'anahtar' }); if (error) throw error;
          S.url = u; const k = await kopru({ op: 'kota' }); bil.className = 'kucuk yeşil'; bil.textContent = `Bağlandı ✓ · Drive: ${boyutYaz(k.kullanilan)} / ${boyutYaz(k.sinir)}`;
        } catch (e) { bil.className = 'kucuk kirmizi'; bil.textContent = C.hataYaz(e); } return; }
      if (b.id === 'ddEskiSil') { const sec = [...kok.querySelectorAll('[data-eski]:checked')].map(i => i.dataset.eski); if (!sec.length) return;
        if (!await C.onayla(`${sec.length} dosya silinsin mi?${sec.some(id => kusKonan(S.L.find(x => x.id === id) || {}).length) ? ' Kuş\'a konmuş olanlar tahtalardan da kalkar.' : ''}`)) return; b.disabled = true;
        for (const id of sec) { const d = S.L.find(x => x.id === id); const { error } = await C.sb.from('umal_dd').delete().eq('id', id); if (error) continue; await kustanSil(kusKonan(d));
          for (const f of [...(d.dosyalar || []), d.ses, d.cevap].filter(x => x && x.id)) { if (!S.L.some(x => x.id !== id && JSON.stringify(x).includes(f.id))) { try { await kopru({ op: 'sil', id: f.id }); } catch (e) {} } }
          S.L = S.L.filter(x => x.id !== id); }
        ayarCiz(); }
    };
    if (S.url) { try { const k = await kopru({ op: 'kota' }), y = k.sinir ? Math.round(k.kullanilan * 100 / k.sinir) : 0, dd = S.L.reduce((s, d) => s + (d.dosyalar || []).reduce((a, f) => a + (+f.boyut || 0), 0), 0);
      const el = $('#ddKota'); if (el) el.innerHTML = `<div class="dd-kota"><i style="width:${y}%"></i></div><b>${boyutYaz(k.kullanilan)}</b> / ${boyutYaz(k.sinir)} dolu (%${y}) · Atlas Sınıf dosyaları yaklaşık ${boyutYaz(dd)} · ${S.L.length} kayıt`; }
      catch (e) { const el = $('#ddKota'); if (el) el.textContent = 'Okunamadı: ' + C.hataYaz(e); } }
  }

  // ---------------------------------------------------------------- iPhone kısayolu
  async function kisayolCiz(yenile) {
    kok.innerHTML = `<div class="sinav-ust" style="margin-top:0"><button class="ikincil" id="ddGeri"><ok-s class=t></ok-s> Atlas Sınıf</button></div><h1>iPhone kısayolu: "Atlas'a gönder"</h1>
      <div class="kart dd-ks"><p class="soluk" style="margin-top:0">Kurduktan sonra iPhone'da bir PDF, fotoğraf ya da videoyu seçip <b>Paylaş → Atlas'a gönder</b>'e dokunursunuz. Dosya Atlas'ın Drive'ına yüklenir ve panel <b>Yeni paylaşım</b> ekranında, dosya ekli olarak açılır; sınıfı seçip gönderirsiniz.</p>
        <h2>1 · Kişisel kısayol anahtarınız</h2><div class="dd-ikili"><input id="ddKsAnahtar" readonly value="Alınıyor…"><button class="birincil" id="ddKsKopya" style="flex:0 0 auto">Kopyala</button></div>
        <div class="soluk kucuk" style="margin-top:6px">Bu anahtar yalnız sizin. Başkasıyla paylaşmayın; paylaştıysanız <button class="bag" id="ddKsYenile">yeni anahtar alın</button> (eski kısayol çalışmaz, yenisini yapıştırırsınız).</div>
        <h2>2 · Kısayolu ekleyin</h2><div id="ddKsLink"></div>
        <h2>3 · Kullanın</h2><ol class="dd-ks-adim"><li>Dosyalar, Fotoğraflar ya da Mail'de dosyayı açın, <b>Paylaş</b> düğmesine dokunun.</li><li>Listede <b>Atlas'a gönder</b>'i seçin (görünmüyorsa listenin sonundaki <b>Eylemleri Düzenle</b>'den ekleyin).</li><li>İlk seferde "izin verilsin mi" sorusuna <b>Her Zaman İzin Ver</b> deyin.</li><li>Panel açılınca sınıfı seçip <b>Gönder</b>'e basın.</li></ol></div>`;
    const el = $('#ddKsAnahtar');
    try { const { data, error } = await C.sb.rpc('umal_dd_kisayol_al', { p_yenile: !!yenile }); if (error) throw error; el.value = data; }
    catch (e) { el.value = ''; el.placeholder = /umal_dd_kisayol/.test(C.hataYaz(e)) ? 'Önce Supabase\'de 20261117050000_umal_dd_kisayol.sql çalıştırılmalı' : 'Alınamadı: ' + C.hataYaz(e); }
    let link = ''; try { const { data } = await C.sb.from('umal_ayarlar').select('deger').eq('anahtar', 'dd_kisayol_link').maybeSingle(); link = (data && data.deger) || ''; } catch (e) {} if (!link) { try { const { data } = await C.sb.rpc('umal_dd_ayar'); link = (data && data.kisayol) || ''; } catch (e) {} }
    $('#ddKsLink').innerHTML = (link ? `<a class="birincil" href="${esc(link)}" target="_blank" rel="noopener" style="display:inline-block;text-decoration:none">Kısayolu iPhone'a ekle</a><div class="soluk kucuk" style="margin-top:6px">Bu bağlantıyı iPhone'da açın → <b>Kısayol Ekle</b>. Anahtar sorulunca yukarıda kopyaladığınız anahtarı yapıştırın.</div>` : '<div class="soluk kucuk">Kısayol bağlantısı henüz eklenmedi. <span class="kurucu-yazi">KURUCU</span> iCloud bağlantısını aşağıya girince burada görünür.</div>')
      + (C.rol === 'bas' ? `<div class="dd-ikili" style="margin-top:10px"><input id="ddKsLinkGir" placeholder="https://www.icloud.com/shortcuts/…" value="${esc(link)}"><button class="ikincil" id="ddKsLinkKaydet" style="flex:0 0 auto">Kaydet</button></div>` : '');
    kok.onclick = async ev => { const b = ev.target.closest('button'); if (!b) return;
      if (b.id === 'ddGeri') { S.ekran = 'liste'; ciz(); return; }
      if (b.id === 'ddKsKopya') { try { await navigator.clipboard.writeText(el.value); b.textContent = 'Kopyalandı ✓'; } catch (e) { el.select(); document.execCommand('copy'); b.textContent = 'Kopyalandı ✓'; } return; }
      if (b.id === 'ddKsYenile') { if (await C.onayla('Yeni anahtar alınsın mı? Eski anahtarla kurulmuş kısayol çalışmayı bırakır.')) kisayolCiz(true); return; }
      if (b.id === 'ddKsLinkKaydet') { const v = $('#ddKsLinkGir').value.trim(); if (v && !/^https:\/\/(www\.)?icloud\.com\/shortcuts\/\w+/.test(v)) return C.uyar('Bağlantı https://www.icloud.com/shortcuts/… biçiminde olmalı.');
        const { error } = await C.sb.from('umal_ayarlar').upsert({ anahtar: 'dd_kisayol_link', deger: v }, { onConflict: 'anahtar' }); if (error) return C.uyar(C.hataYaz(error)); kisayolCiz(); }
    };
  }

  window.UmalDD = { ac };
})();
