// K-625: İdari işlemler — Disiplin bölümünün içinde. v37 (Disiplin Kurulu Yönetim Sistemi) modüllerinin Atlas'a taşınmış hâli:
// Sorumluluk ve Beceri Sınavı · Telafi Sınavı · Kurul ve Komisyonlar · Sınıf Oluşturma · Veli Toplantısı.
// Veri: Supabase umal_idari (anahtar → JSON), yalnız idare (baş yönetici, yönetici). Öğrenci listesi ve ders programı panelden gelir.
(function () {
  'use strict';
  let C = null, kok = null, geri = null;
  const tr = 'tr';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const onayla = m => window.UmalSor.onayla(m), uyar = m => window.UmalSor.uyar(m), girdiAl = (m, v) => window.UmalSor.girdiAl(m, v);
  const SV = ['9', '10', '11', '12'], SVR = { 9: '#22e8ff', 10: '#3ef08a', 11: '#b06bff', 12: '#ff9a3a' };
  const seviye = s => (/^(\d+)/.exec(String(s || '')) || [])[1] || '';
  const sinifSira = (a, b) => String(a).localeCompare(String(b), tr, { numeric: true });
  const norm = s => String(s || '').toLocaleLowerCase(tr).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i').replace(/[^a-z0-9]+/g, ' ').trim();
  const tGos = t => t ? new Date(t + 'T12:00:00').toLocaleDateString(tr, { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—';
  const gunAd = t => t ? new Date(t + 'T12:00:00').toLocaleDateString(tr, { weekday: 'long' }) : '';
  const bugun = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const gunEkle = (t, n) => { const d = new Date(t + 'T12:00:00'); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const egitimYili = () => { const d = new Date(), y = d.getFullYear(); return d.getMonth() >= 7 ? `${y}-${y + 1}` : `${y - 1}-${y}`; };
  const MUDUR = 'Erdoğan AKKAYA';
  const LOGO = () => new URL('okul-logo.png', location.href).href;   // 26 Kasım 2026: bugünkü evraklarda resmî yazışmadaki gibi sol üstte okul amblemi
  const IK = {
    sorumluluk: 'M5 4.5h14v16H5zM9 4.5V3h6v1.5M8.5 10h7M8.5 13.5h7M8.5 17h4',
    telafi: 'M4 6h16v14H4zM4 10.5h16M8.5 3.5v4M15.5 3.5v4M8 14.5h3M13 14.5h3M8 17.5h3',
    kurul: 'M12 4.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6ZM5 7a2.3 2.3 0 1 1 0 4.6A2.3 2.3 0 0 1 5 7ZM19 7a2.3 2.3 0 1 1 0 4.6A2.3 2.3 0 0 1 19 7ZM6.5 20c0-3.2 2.5-5.6 5.5-5.6s5.5 2.4 5.5 5.6M1.5 18c0-2.2 1.4-3.8 3.5-4.2M22.5 18c0-2.2-1.4-3.8-3.5-4.2',
    sinifOlustur: 'M3.5 4h7v7h-7zM13.5 4h7v7h-7zM3.5 14h7v7h-7zM13.5 14h7v7h-7zM7 7.5h0M17 7.5h0',
    evrak: 'M3.5 6.5a1.5 1.5 0 0 1 1.5-1.5h4l2 2h8a1.5 1.5 0 0 1 1.5 1.5v9.5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5ZM8 12.5h8M8 15.5h5',
    zumre: 'M5 3.5h10l4 4V20.5H5zM15 3.5V7.5h4M8 11h8M8 14h8M8 17h5',
    devam: 'M4 5.5h16v15H4zM4 10h16M8.5 3.5v4M15.5 3.5v4M9 13.5l6 5M15 13.5l-6 5',
    dyk: 'M3.5 5.5h17v14h-17zM3.5 10h17M8 5.5v14M12 13h6M12 16.5h4',
    dilek: 'M4 5.5h16v11H9l-5 4zM8 9.5h8M8 12.5h5',
    video: 'M3.5 6h17v12h-17zM10 9.5v5l4.5-2.5z',
    evde: 'M3.5 11.5 12 4l8.5 7.5M6 10v9.5h12V10M10 19.5v-5h4v5',
    sosyal: 'M12 3.5l2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.5-4.8 2.5.9-5.4-3.9-3.8 5.4-.8zM4 21h16',
    sorumluOgr: 'M9 4.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6ZM3.5 20c0-3.4 2.4-6 5.5-6 1.6 0 3 .7 4 1.8M17.5 12l1.3 2.6 2.7.4-2 1.9.5 2.7-2.5-1.3-2.5 1.3.5-2.7-2-1.9 2.7-.4z',
    turnuva: 'M7 4h10v4a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20.5h7M9.5 17h5v3.5h-5z',
    tahliye: 'M12 3.5 21 19.5H3zM12 9.5v4.5M12 16.8v.2',
    ariza: 'M14.5 5.5a4 4 0 0 0-5.3 5.3L4 16l4 4 5.2-5.2a4 4 0 0 0 5.3-5.3l-2.6 2.6-2.4-.6-.6-2.4z',
    kutuphane: 'M4 4.5h4v15H4zM9.5 4.5h4v15h-4zM15 5.5l3.8-1 3.2 14-3.8 1z',
    ziyaretci: 'M9 4.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6ZM3.5 20c0-3.3 2.4-5.8 5.5-5.8s5.5 2.5 5.5 5.8M16 8h5M18.5 5.5v5M15.5 14.5h5',
    demirbas: 'M3.5 8 12 3.5 20.5 8v8L12 20.5 3.5 16zM3.5 8 12 12.5 20.5 8M12 12.5v8',
    mezun: 'M2.5 9 12 4.5 21.5 9 12 13.5zM6.5 11v5c2.5 2.2 8.5 2.2 11 0v-5M21.5 9v5',
    site: 'M3.5 5h17v14h-17zM3.5 9h17M7 7h0M10 7h0M7 12.5h6M7 15.5h10',
    sok: 'M4 4.5h11l5 5V19.5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5.5a1 1 0 0 1 1-1ZM15 4.5V9.5h5M7 13h4M7 16.5h7M14.5 13.5l1.4 1.4 2.6-2.8',
    denetim: 'M9 4h6v3H9zM7 5.5H6a1 1 0 0 0-1 1V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6.5a1 1 0 0 0-1-1h-1M8.5 12.5l2 2 4.5-4.5M8.5 18h7',
    veli: 'M8 4.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6ZM16.5 7a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM2.5 20c0-3.4 2.4-6 5.5-6s5.5 2.6 5.5 6M13.5 20c.2-2.8 1.5-4.8 3.6-5.2 2.4-.4 4.2 1.6 4.4 5.2',
  };
  const ikon = (k, b = 22) => `<svg viewBox="0 0 24 24" width="${b}" height="${b}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${IK[k] || ''}"/></svg>`;
  const MODULLER = [['sorumluluk', 'Sorumluluk ve Beceri Sınavı', 'öğrenci ve ders, dağıtım, raporlar'], ['telafi', 'Telafi Sınavı', 'takvimden aktar, gün gün düzenle'], ['kurul', 'Kurul ve Komisyonlar', 'branşa göre öneri, yazdırma'],
    ['sinifOlustur', 'Sınıf Oluşturma', 'dengeli şube dağılımı'], ['veli', 'Veli Toplantısı', 'davet, katılım, tutanak'], ['sok', 'Şube Öğretmenler Kurulu', 'ŞÖK dosyası: tutanak, imza, değerlendirme'], ['evrak', 'Evraklar', 'sınıf rehberlik listesi, izin belgesi, faaliyetli öğrenci belgesi, geç kalan çizelgesi, dönem sonu iş ve işlemleri, öğrenci kayıt dosyası, ders zaman çizelgesi'], ['zumre', 'Zümre Tutanakları', 'eylül, şubat, haziran toplantıları · MEB yazısından gündem'], ['devam', 'Devamsızlık', 'e-Okul listesinden uyarılar, veli bildirimi (md. 36)'], ['dyk', 'DYK Programı', 'okul dersleri sonrası kurs programı, öğretmen programları'], ['dilek', 'Dilek ve Şikâyetler', 'okul sitesinden gelen mesajlar'], ['site', 'Okul İnternet Sitesi', 'duyuru, etkinlik takvimi, videolar, müdür mesajı, kadro, kulüpler'], ['evde', 'Evde Eğitim Alan Öğrenciler', 'resmî yazıdan öğrenci, dersler ve öğretmenler'], ['sosyal', 'Sosyal Etkinlikler', 'kulüpler, etkinlikler, fotoğraf, belgeler'], ['turnuva', 'Okul Turnuvası', 'satranç / mangala: kayıt, lig, eleme, belgeler'], ['sorumluOgr', 'Öğrenci Sorumluları', 'turnuva / yarışma düzenleyen öğrencilere tahta şifresi'], ['tahliye', 'Tahliye Yoklaması', 'tatbikat ve acil durumda sınıf sınıf sayım'], ['ariza', 'Arıza ve Bakım', 'fotoğraflı bildirim, yapıldı takibi'], ['kutuphane', 'Kütüphane', 'kitaplar, ödünç, geciken'], ['ziyaretci', 'Ziyaretçi Kaydı', 'giriş-çıkış, kimi görmeye geldi'], ['demirbas', 'Demirbaş', 'yer yer liste, sayım'], ['mezun', 'Mezunlar', 'yerleşme, yıllara göre başarı'], ['denetim', 'Ders Denetimi', 'müdür ders gözlem formu, denetim takvimi, dönem raporu']];

  // ---------------------------------------------------------------- veri
  async function oku(anahtar) {
    const { data, error } = await C.sb.from('umal_idari').select('veri,guncel').eq('anahtar', anahtar).maybeSingle();
    if (error) throw error;
    return data ? data.veri : null;
  }
  async function yaz(anahtar, veri) {
    const { error } = await C.israrla(() => C.sb.from('umal_idari').upsert({ anahtar, veri, guncel: new Date().toISOString(), guncelleyen: C.eposta }, { onConflict: 'anahtar' }));
    if (error) throw error;
  }
  async function liste(onek) {
    const { data, error } = await C.sb.from('umal_idari').select('anahtar,veri,guncel').like('anahtar', onek + '%');
    if (error) throw error;
    return data || [];
  }
  const kurulumHata = e => /umal_idari/.test((e && e.message) || '') ? 'Supabase\'de <b>20261115050000_umal_idari.sql</b> çalıştırılmalı.' : esc(C.hataYaz(e));

  // ---------------------------------------------------------------- okul verisi (panelden)
  let OGR = [], PRG = null;
  const siniflar = () => [...new Set(OGR.map(o => o.sinif))].filter(s => /^\d+-/.test(s)).sort(sinifSira);
  function ogretmenler() {   // ders programından: ad, branş (en çok girdiği ders), sınıflar
    const M = new Map();
    for (const [s, H] of Object.entries((PRG && PRG.siniflar) || {})) for (const h of Object.values(H || {})) for (const ad of (h.ogretmen || [])) {
      const x = M.get(ad) || { ad, dersler: {}, siniflar: new Set() }; x.dersler[h.ders] = (x.dersler[h.ders] || 0) + 1; x.siniflar.add(s); M.set(ad, x);
    }
    return [...M.values()].map(x => ({ ad: x.ad, brans: Object.entries(x.dersler).sort((a, b) => b[1] - a[1])[0][0], siniflar: [...x.siniflar].sort(sinifSira) })).sort((a, b) => a.ad.localeCompare(b.ad, tr));
  }
  function sinifDersleri(s) { const L = new Set(); for (const h of Object.values(((PRG && PRG.siniflar) || {})[s] || {})) if (h.ders) L.add(h.ders); return [...L].sort((a, b) => a.localeCompare(b, tr)); }
  // K-664: telafi için ders anahtarı (panelin Sınav Takvimi'yle aynı): Seçmeli/S., T.C., "ve Ahlak Bilgisi", "ve Atatürkçülük", Yabancı Dil = İngilizce, büyük/küçük harf ve i̇ farkları yok sayılır
  const dersAn = a => String(a || '').normalize('NFC').replace(/\u0307/g, '').toLocaleLowerCase('tr').replace(/\u0307/g, '').replace(/[’'`]/g, "'").replace(/\s+/g, ' ').trim()
    .replace(/^seçmeli (?!din dersleri)/, 's. ').replace(/^s\s*\.\s*/, 's. ').replace(/^(t\s*\.\s*c\s*\.?|tc|türkiye cumhuriyeti)\s+/, '').replace(/^s\. (t\s*\.\s*c\s*\.?|tc|türkiye cumhuriyeti)\s+/, 's. ')
    .replace(/ ve ahlak bilgisi\b/, '').replace(/ ve atatürkçülük\b/, '').replace(/^(birinci |1\. )?yabancı dil( \(?ingilizce\)?)?$/, 'ingilizce').replace(/\s+/g, ' ').trim()
    .replace(/^s\. (?!(türk dili ve edebiyatı|ingilizce|htde))/, '');
  // K-672: senaryo yalnız OYSS derslerine (uygulama.js ile aynı liste)
  const OYSS = new Set(['türk dili ve edebiyatı', 'matematik', 'fizik', 'kimya', 'biyoloji', 'tarih', 'coğrafya', 'din kültürü', 'felsefe', 'ingilizce']);
  const oyssDers = (a, v) => String(v) !== '12' && String(a || '').split(/\s*\/\s*|\n/).some(x => { const k = dersAn(x.replace(/\s*\([^)]*\)\s*$/, '')); return OYSS.has(k) && !(String(v) === '11' && k === 'ingilizce'); });
  // sınav yapılmayan / panelde gösterilmeyen dersler (hedef temelli, rehberlik, müzik, beden-spor, görsel sanatlar, proje…)
  const sinavsizDers = a => /htde|hedef temelli|rehberlik|müzik|beden eğitimi|spor eğitimi|görsel sanatlar|drama|sosyal etkinlik/.test(dersAn(a));
  const satirDers = l => String(l).replace(/\s*\([^)]*\)\s*$/, '').trim();
  // seviyenin sınavlı dersleri: aynı ders tek satır (ad: programdaki ilk yazım)
  function telafiDersleri(v) { const M = new Map(); for (const s of siniflar().filter(x => seviye(x) === v)) for (const d of sinifDersleri(s)) { if (sinavsizDers(d)) continue; const k = dersAn(d); if (!M.has(k)) M.set(k, { ad: d, S: new Set() }); M.get(k).S.add(s); }
    return new Map([...M.values()].map(x => [x.ad, x.S])); }
  // kayıtlı telafi hücrelerinden sınavsız dersleri çıkarır, aynı dersi bir kez bırakır
  function tfTemizle(P) { let n = 0; for (const g of P.gunler || []) for (const sl of g.slot || []) for (const v of SV) { const L = String(sl['s' + v] || '').split('\n').filter(z => z.trim()), Y = [], K = new Set();
      for (const l of L) { const d = satirDers(l), k = dersAn(d); if (sinavsizDers(d) || K.has(k)) { n++; continue; } K.add(k); Y.push(l); } sl['s' + v] = Y.join('\n'); } return n; }
  function seviyeDersleri(v) { const M = new Map(); for (const s of siniflar().filter(x => seviye(x) === v)) for (const d of sinifDersleri(s)) (M.get(d) || M.set(d, new Set()).get(d)).add(s); return M; }

  // ---------------------------------------------------------------- ortak görünüm
  const bas = (ad, alt, sag) => `<div class="ds-ust"><div><button class="bag geri-hap" data-id-geri="1"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>${esc(geri.ad)}</button><h1 style="margin:2px 0 0">${esc(ad)}</h1>${alt ? `<span class="soluk kucuk">${alt}</span>` : ''}</div><div class="dugmeler id-bas-sag" style="margin:0">${sag || ''}</div></div>`;
  const bilgi = (m, tur) => { const b = kok.querySelector('#idBilgi'); if (b) { b.className = 'id-bilgi ' + (tur || ''); b.textContent = m || ''; } };
  // K-627: idari çıktılar panelin rapor tasarımıyla (lacivert-camgöbeği bant, logo, ayak) — resmî disiplin formları ayrı, resmî düzende kalır
  const ID_CSS = `.id-belge{padding:5mm 14mm 0}.id-belge table{width:100%;border-collapse:collapse;font-size:9pt;margin:2mm 0 4mm}
.id-belge th{background:#13305a;color:#fff;padding:1.8mm 2mm;text-align:left;font-size:8.4pt;font-weight:700}.id-belge td{padding:1.6mm 2mm;border-bottom:.2mm solid #e3e9f1;vertical-align:top}
.id-belge tr{page-break-inside:avoid}.id-belge tbody tr:nth-child(even) td,.id-belge tr:nth-child(even) td{background:#f7f9fc}
.id-belge p{margin:2mm 0;line-height:1.5}.id-belge p[style*="center"]{color:#13305a;font-size:10.5pt;letter-spacing:.3px}.id-belge .k{font-size:8.5pt;color:#5b6b82}
.id-belge .imza{justify-content:space-around;gap:10mm;margin:14mm 0 0}.id-belge .imza div{min-width:45mm;width:auto}
.id-belge .sayfa{page-break-after:always}.id-belge .sayfa:last-child{page-break-after:auto}.id-belge h2{margin-top:6mm}`;
  function belgeKabuk(baslik, govde, yatay, alt) {
    if (C.raporYazdir && C.raporBant) return { rapor: true, govde: C.raporBant(esc(baslik), alt || esc(`${new Date().getFullYear() - (new Date().getMonth() < 8 ? 1 : 0)}-${new Date().getFullYear() + (new Date().getMonth() < 8 ? 0 : 1)} Eğitim Öğretim Yılı · İdari İşlemler`)) + `<style>${ID_CSS}</style><div class="id-belge">${govde}</div>`, baslik };
    return belgeKabukEski(baslik, govde, yatay);
  }
  function belgeGoster(k, ad, yatay) { if (k && k.rapor) C.raporYazdir(k.govde, ad, yatay); else C.belgeOnizle(k, ad, yatay); }
  function belgeKabukEski(baslik, govde, yatay) {
    return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>${esc(baslik)}</title><style>
@page{size:A4 ${yatay ? 'landscape' : 'portrait'};margin:12mm}*{box-sizing:border-box}body{font-family:Arial,Helvetica,sans-serif;font-size:10.5pt;color:#000;margin:0;padding:12mm}
.ust{text-align:center;font-weight:bold;line-height:1.35}.ust img{height:18mm;display:block;margin:0 auto 2mm}h1{font-size:12.5pt;text-align:center;margin:5mm 0 4mm}h2{font-size:11pt;margin:5mm 0 2mm}
table{width:100%;border-collapse:collapse;margin:2mm 0}td,th{border:1px solid #000;padding:1.5mm 2mm;vertical-align:top;text-align:left}th{background:#e8eef4}
.imza{display:flex;justify-content:space-around;gap:10mm;margin-top:14mm;text-align:center}.imza div{min-width:45mm;border-top:1px solid #000;padding-top:2mm}
p{margin:2mm 0;line-height:1.45}.k{font-size:9pt}.sayfa{page-break-after:always}.sayfa:last-child{page-break-after:auto}@media print{body{padding:0}}</style></head><body${yatay ? ' class="yatay"' : ''}>
<div class="ust"><img src="${esc(C.logo)}" alt="">T.C.<br>ÜMRANİYE KAYMAKAMLIĞI<br>ÜMRANİYE MERKEZ ANADOLU LİSESİ MÜDÜRLÜĞÜ</div><h1>${esc(baslik)}</h1>${govde}</body></html>`;
  }
  function indir(ad, satirlar) { try { const b = window.UmalZip.xlsx(satirlar, ad.slice(0, 30)); const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = ad + '.xlsx'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); } catch (e) { uyar('Excel dosyası hazırlanamadı.'); } }
  function tabloOku(metin) {   // Excel'den yapıştırılan (sekme) ya da CSV (; ,) satırlar
    const satir = String(metin || '').replace(/^﻿/, '').split(/\r?\n/).filter(l => l.trim());
    if (!satir.length) return [];
    const ayr = satir.some(l => l.includes('\t')) ? '\t' : (satir[0].split(';').length > satir[0].split(',').length ? ';' : ',');
    return satir.map(l => { const o = []; let c = '', q = false; for (let i = 0; i < l.length; i++) { const h = l[i]; if (q) { if (h === '"' && l[i + 1] === '"') { c += '"'; i++; } else if (h === '"') q = false; else c += h; } else if (h === '"') q = true; else if (h === ayr) { o.push(c.trim()); c = ''; } else c += h; } o.push(c.trim()); return o; }).filter(r => !/^sep=/i.test(r[0] || ''));
  }
  async function zipOku(B, ad) {   // .docx içinden tek dosya (merkezi dizin + deflate-raw)
    const dv = new DataView(B.buffer, B.byteOffset, B.byteLength), dec = new TextDecoder(); let e = B.length - 22; while (e > 0 && dv.getUint32(e, true) !== 0x06054b50) e--; if (e <= 0) throw new Error('Dosya açılamadı');
    const n = dv.getUint16(e + 10, true); let o = dv.getUint32(e + 16, true);
    for (let i = 0; i < n; i++) { const yon = dv.getUint16(o + 10, true), bs = dv.getUint32(o + 20, true), al = dv.getUint16(o + 28, true), el = dv.getUint16(o + 30, true), cl = dv.getUint16(o + 32, true), lo = dv.getUint32(o + 42, true), a = dec.decode(B.subarray(o + 46, o + 46 + al)); o += 46 + al + el + cl;
      if (a !== ad) continue; const ba = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true), ham = B.subarray(ba, ba + bs);
      return yon === 0 ? dec.decode(ham) : await new Response(new Blob([ham]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(); }
    return ''; }
  async function dosyaSatirlar(f) {   // K-737: Excel (.xlsx/.xls), Word (.docx), PDF (metinli), CSV/TXT → satır dizileri
    const ad = f.name.toLowerCase();
    if (/\.xlsx$/.test(ad)) return await C.xlsxSatirlar(f);
    if (/\.(xls|html?|xml)$/.test(ad)) return await C.xlsSatirlar(f);
    if (/\.doc$/.test(ad)) throw new Error('Eski Word (.doc) dosyası okunamıyor. Word\'de "Farklı kaydet → .docx" ya da PDF yapıp tekrar seçin.');
    if (/\.docx$/.test(ad)) {
      const x = await zipOku(new Uint8Array(await f.arrayBuffer()), 'word/document.xml'); if (!x) throw new Error('Word dosyası açılamadı');
      const d = new DOMParser().parseFromString(x, 'application/xml'), E = (n, t) => [...n.getElementsByTagNameNS('*', t)], R = [];
      const metin = n => E(n, 'p').map(p => E(p, 't').map(t => t.textContent).join('')).join(' ').replace(/\s+/g, ' ').trim();
      const govde = E(d, 'body')[0]; if (!govde) return R;
      [...govde.children].forEach(n => { if (n.localName === 'tbl') E(n, 'tr').forEach(tr => { const r = [...tr.children].filter(c => c.localName === 'tc').map(metin); if (r.some(Boolean)) R.push(r); });
        else if (n.localName === 'p') { const t = E(n, 't').map(t => t.textContent).join('').trim(); if (t) R.push(t.split(/\t+|\s{3,}/).map(z => z.trim()).filter(Boolean)); } });
      return R; }
    if (/\.pdf$/.test(ad)) {
      const pdfjs = await import(new URL('soru/pdf.min.mjs', location.href).href); pdfjs.GlobalWorkerOptions.workerSrc = new URL('soru/pdf.worker.min.mjs', location.href).href;
      const doc = await pdfjs.getDocument({ data: new Uint8Array(await f.arrayBuffer()) }).promise, R = [];
      for (let p = 1; p <= doc.numPages; p++) { const it = (await (await doc.getPage(p)).getTextContent()).items.filter(i => i.str && i.str.trim()), S = [];
        it.forEach(i => { const y = i.transform[5], x = i.transform[4], s = S.find(q => Math.abs(q.y - y) < 3); (s || (S.push({ y, W: [] }), S[S.length - 1])).W.push({ x, w: i.width || 0, t: i.str }); });
        S.sort((a, b) => b.y - a.y).forEach(s => { s.W.sort((a, b) => a.x - b.x); const r = []; let son = -1e9; s.W.forEach(w => { if (r.length && w.x - son < 8) r[r.length - 1] += (w.x - son > 1.5 ? ' ' : '') + w.t; else r.push(w.t); son = w.x + w.w; }); const t = r.map(z => z.trim()).filter(Boolean); if (t.length) R.push(t); }); }
      if (!R.length) throw new Error('PDF\'te metin yok (taranmış belge). Word ya da Excel hâlini seçin.');
      return R; }
    let t = await f.text(); if (/�/.test(t)) { try { t = new TextDecoder('windows-1254').decode(await f.arrayBuffer()); } catch (e) {} }
    return tabloOku(t); }
  function yapistirPenceresi(baslik, aciklama, ok) {
    C.pencereAc(`<h2 style="margin-top:0">${esc(baslik)}</h2><div class="soluk kucuk" style="margin-bottom:8px">${aciklama}</div>
      <textarea id="idYap" rows="10" style="width:100%;box-sizing:border-box" placeholder="Excel'de satırları seçip kopyalayın, buraya yapıştırın" data-bicim="yok"></textarea>
      <div class="dugmeler" style="justify-content:space-between;margin-top:10px"><label class="ikincil" style="cursor:pointer;padding:9px 14px;border-radius:12px">Dosya seç · Excel, Word, PDF, CSV<input type="file" id="idDosya" accept=".xlsx,.xls,.docx,.doc,.pdf,.csv,.txt" style="display:none"></label><button class="birincil" id="idYapOk">İçeri al</button></div>`);
    document.getElementById('idDosya').onchange = async ev => { const f = ev.target.files[0]; if (!f) return; const ta = document.getElementById('idYap'); ta.value = 'Okunuyor…';
      try { const R = await dosyaSatirlar(f); ta.value = R.map(r => r.map(c => String(c == null ? '' : c).replace(/[\t\r\n]+/g, ' ').trim()).join('\t')).join('\n'); if (!R.length) uyar('Dosyada satır bulunamadı.'); } catch (e) { ta.value = ''; uyar(e.message || 'Dosya okunamadı.'); } };
    document.getElementById('idYapOk').onclick = () => { const R = tabloOku(document.getElementById('idYap').value); if (!R.length) { uyar('Yapıştırılan satır yok.'); return; } C.pencereKapat(); ok(R); };
  }
  const baslikBul = (R, adlar) => { const h = (R[0] || []).map(norm); const i = h.findIndex(x => adlar.includes(x)); return i; };

  // ================================================================ 1) SORUMLULUK VE BECERİ SINAVI
  // v37 "Merlif" panelinin iş akışı (ad kullanılmadan): sınav → öğrenci/ders → öğretmen → tarih ve kurallar → otomatik dağıtım → liste/tablo → görevli/salon → raporlar
  const SB = { W: null, ekran: 'ana', sec: new Set(), taslak: { ders: '', sinif: '', ogr: new Set() }, degisti: false };
  const sbBos = () => ({ id: 'sb' + uid(), yil: egitimYili(), donem: 'OCAK', tur: 'SORUMLULUK', mudur: MUDUR, mudurYrd: '', atamalar: [], ogretmenler: [], sinavlar: [], oturumlar: [], otoSayi: 0, gunluk: 2, ayniGun: true, oncelik: 'ogrenci', cakisma: true });
  const sbP = () => (SB.W.programlar || []).find(p => p.id === SB.W.secili) || null;
  const SB_MENU = [
    ['GİRİŞLER', [['bilgi', 'Sınav Bilgileri', 'yıl, dönem, tür, müdür'], ['ogrenci', 'Öğrenci ve Ders Girişi', 'sınava girecekler'], ['ogretmen', 'Öğretmen Girişi', 'görev alacaklar'], ['tarih', 'Tarih ve Kurallar', 'oturumlar, günlük sınır']]],
    ['PROGRAM VE ATAMALAR', [['liste', 'Sınav Takvimi (Liste)', 'dağıt, kilitle, birleştir'], ['tablo', 'Sınav Takvimi (Tablo)', 'tek dokunuşla yerleştir'], ['gorev', 'Görevli ve Salon', 'öğretmen, komisyon, gözcü, salon']]],
    ['RAPORLAR', [['r-takvim', 'Sınav Takvimi', 'afiş / liste'], ['r-ogrenci', 'Öğrenci El Programı', 'öğrenci başına'], ['r-ogretmen', 'Öğretmen El Programı', 'öğretmen başına'], ['r-sayi', 'Öğretmen Görev Sayıları', 'kim kaç görev'], ['r-imza', 'Öğretmen İmza Sirküsü', 'görev tebliği']]],
  ];
  const atamaBul = (p, ders, sinif) => p.atamalar.find(a => a.ders === ders && a.sinif === sinif);
  const sinavOgr = (p, x) => (atamaBul(p, x.ders, x.sinif) || { ogr: [] }).ogr;
  function sbCakisma(p) {
    const out = [];
    for (const x of p.sinavlar) {
      if (!x.tarih) continue; const A = sinavOgr(p, x);
      for (const y of p.sinavlar) {
        if (y.id <= x.id || y.tarih !== x.tarih || !x.saat || x.saat !== y.saat) continue;
        const ort = A.filter(n => sinavOgr(p, y).includes(n)).length;
        if (ort) out.push({ t: x.tarih, id: [x.id, y.id], m: `${tGos(x.tarih)} ${x.saat}: ${x.ders} (${x.sinif}) ile ${y.ders} (${y.sinif}) aynı oturumda, ${ort} öğrenci ortak.` });
        if (x.salon && x.salon === y.salon) out.push({ t: x.tarih, id: [x.id, y.id], m: `${tGos(x.tarih)} ${x.saat}: ${x.salon} salonu iki sınava verilmiş.` });
        for (const g of ['ogretmen', 'komisyon']) if (x[g] && (x[g] === y.ogretmen || x[g] === y.komisyon)) out.push({ t: x.tarih, id: [x.id, y.id], m: `${tGos(x.tarih)} ${x.saat}: ${x[g]} aynı saatte iki sınavda görevli.` });
      }
      const fazla = A.filter(n => p.sinavlar.filter(y => y.tarih === x.tarih && sinavOgr(p, y).includes(n)).length > p.gunluk);
      if (fazla.length) out.push({ t: x.tarih, id: [x.id], m: `${tGos(x.tarih)}: ${fazla.length} öğrencinin bu gün ${p.gunluk} sınırını aşan sınavı var.` });
    }
    const g = new Set(); return out.filter(o => !g.has(o.m) && g.add(o.m));
  }
  const dagitilmamis = p => p.atamalar.filter(a => !p.sinavlar.some(x => x.ders === a.ders && x.sinif === a.sinif && x.tarih));
  function sbOtomatik(p) {
    if (!p.atamalar.length) return 'Önce Öğrenci ve Ders Girişi bölümünde dersleri ekleyin.';
    const O = p.oturumlar.filter(o => o.oto).sort((a, b) => (a.tarih + a.saat).localeCompare(b.tarih + b.saat));
    if (!O.length) return 'Önce Tarih ve Kurallar bölümünde en az bir oturum ekleyip otomatik dağıtımı açın.';
    const yuk = a => a.ogr.reduce((t, n) => t + p.atamalar.filter(b => b.ogr.includes(n)).length, 0);
    const sira = dagitilmamis(p).filter(a => { const x = p.sinavlar.find(y => y.ders === a.ders && y.sinif === a.sinif); return !(x && x.kilit); })
      .sort((a, b) => p.oncelik === 'ogrenci' ? b.ogr.length - a.ogr.length : yuk(b) - yuk(a)).slice(0, p.otoSayi > 0 ? p.otoSayi : undefined);
    let yer = 0;
    for (const a of sira) {
      const aday = O.map(o => { const gun = p.sinavlar.filter(x => x.tarih === o.tarih); return { o, gun, say: gun.filter(x => x.saat === o.saat).length, ayni: gun.some(x => norm(x.ders) === norm(a.ders)) }; })
        .filter(({ o, gun, say }) => say < (o.enCok || 99) && !a.ogr.some(n => gun.filter(x => sinavOgr(p, x).includes(n)).length >= p.gunluk) && !gun.some(x => x.saat === o.saat && sinavOgr(p, x).some(n => a.ogr.includes(n))))
        .sort((x, y) => (p.ayniGun ? (y.ayni - x.ayni) : 0) || (x.say - y.say));
      const o = aday[0] && aday[0].o; let x = p.sinavlar.find(y => y.ders === a.ders && y.sinif === a.sinif);
      if (!x) { x = { id: 'x' + uid(), kod: 'SNV-' + String(p.sinavlar.length + 1).padStart(3, '0'), ders: a.ders, sinif: a.sinif, tarih: '', saat: '', oturum: '', sure: '40', salon: '', ogretmen: '', komisyon: '', gozcu: '', kilit: false }; p.sinavlar.push(x); }
      if (o) { x.tarih = o.tarih; x.saat = o.saat; x.oturum = String(O.indexOf(o) + 1); yer++; }
    }
    return `${sira.length} sınav ele alındı; ${yer} tanesi tarih ve saate yerleştirildi${yer < sira.length ? `, ${sira.length - yer} tanesi için uygun oturum bulunamadı (kuralları ya da oturumları gözden geçirin)` : ''}.`;
  }
  async function sorumluluk() {
    if (!SB.W) { kok.innerHTML = '<div class="soluk">Yükleniyor…</div>'; try { SB.W = (await oku('sorumluluk')) || { secili: '', programlar: [] }; } catch (e) { kok.innerHTML = bas('Sorumluluk ve Beceri Sınavı') + `<div class="kart">${kurulumHata(e)}</div>`; return; } }
    sbCiz();
  }
  async function sbKaydet(m) { try { await yaz('sorumluluk', SB.W); SB.degisti = false; bilgi(m || 'Kaydedildi.', 'yesil'); } catch (e) { bilgi('Kaydedilemedi: ' + C.hataYaz(e), 'kirmizi'); } }
  function sbCiz() {
    const p = sbP(), e = SB.ekran;
    const yan = `<aside class="id-yan"><h3>Sınavlar<button class="birincil id-mini" data-sb="yeni">+ Yeni sınav</button></h3>
      ${(SB.W.programlar || []).map(x => `<button class="id-prg ${x.id === SB.W.secili ? 'secili' : ''}" data-sbp="${x.id}"><b>${esc(x.tur)}</b><small>${esc(x.yil)} · ${esc(x.donem)}</small></button>`).join('') || '<div class="soluk kucuk">Kayıtlı sınav yok.</div>'}
      ${p ? `<div class="id-ozet"><span>Ders</span><b>${p.atamalar.length}</b><span>Yerleşen</span><b>${p.sinavlar.filter(x => x.tarih).length}</b><span>Oturum</span><b>${p.oturumlar.length}</b></div>` : ''}
      ${p ? '<button class="ikincil id-mini" data-sb="kaydet" style="margin-top:10px">Kaydet</button>' : ''}</aside>`;
    let ic = '';
    if (e === 'ana') ic = p ? SB_MENU.map(([b, L]) => `<section class="id-grup"><h2>${b}</h2><div class="id-kartlar">${L.map(([k, ad, alt]) => `<button data-sbe="${k}"><b>${ad}</b><small>${alt}</small></button>`).join('')}</div></section>`).join('')
      : '<div class="kart"><b>Önce bir sınav açın.</b><div class="soluk" style="margin-top:6px">"+ Yeni sınav" ile başlayın. Ders, öğrenci, oturum ve görevler bu sınavın içinde saklanır; sonra soldaki listeden yeniden açarsınız.</div></div>';
    else if (!p) { SB.ekran = 'ana'; return sbCiz(); }
    else ic = `<div class="id-modbas"><button class="ikincil geri-hap" data-sbe="ana"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>Sınav menüsü</button><h2>${esc((SB_MENU.flatMap(x => x[1]).find(x => x[0] === e) || [])[1] || '')}</h2></div>` + ({ bilgi: sbBilgi, ogrenci: sbOgrenci, ogretmen: sbOgretmen, tarih: sbTarih, liste: sbListe, tablo: sbTablo, gorev: sbGorev }[e] || sbRapor)(p);
    kok.innerHTML = bas('Sorumluluk ve Beceri Sınavı', p ? `${esc(p.yil)} · ${esc(p.donem)} · ${esc(p.tur)} SINAVI` : 'Sınav açın ya da seçin', '') + `<div class="id-sb">${yan}<section>${ic}<div id="idBilgi" class="id-bilgi"></div></section></div>`;
  }
  const secim = (ad, deger, L) => `<div class="cipler">${L.map(x => `<button class="cip ${deger === x ? 'secili' : ''}" data-sbalan="${ad}" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div>`;
  function sbBilgi(p) {
    return `<div class="kart id-form"><label>Öğretim yılı<input data-sbg="yil" value="${esc(p.yil)}"></label>
      <div><span class="id-et">Dönem</span>${secim('donem', p.donem, ['OCAK', 'HAZİRAN', 'EYLÜL', 'EK SINAV'])}</div>
      <div><span class="id-et">Sınav türü</span>${secim('tur', p.tur, ['SORUMLULUK', 'BECERİ', 'ORTAK', 'ÖZEL'])}</div>
      <label>Okul müdürü<input data-sbg="mudur" value="${esc(p.mudur)}"></label><label>Nöbetçi müdür yardımcısı<input data-sbg="mudurYrd" value="${esc(p.mudurYrd)}" placeholder="Adı soyadı"></label></div>
      <div class="dugmeler dg-2"><button class="ikincil" data-sb="sil" style="margin-right:auto;color:var(--kirmizi)">Bu sınavı sil</button><button class="ikincil" data-sb="kaydet">Kaydet</button><button class="birincil" data-sbe="ogrenci">Sonraki: Öğrenci ve ders →</button></div>`;
  }
  // 30 Kasım 2026: e-Okul'dan indirilen sorumluluk listesi toplu yüklenir (Excel / CSV / PDF ya da yapıştırma); öğrenciler tek tek seçilmez.
  // Sütunlar başlık satırından bulunur: Okul No, Adı Soyadı (ya da Adı + Soyadı), Sınıfı/Şubesi, Ders, Dersin sınıf düzeyi (isteğe bağlı).
  const sbSube = x => { const m = /(9|10|11|12)\D{0,24}?([A-ZÇĞİÖŞÜ])(?![a-zçğıöşü])/.exec(String(x || '').toLocaleUpperCase(tr)); return m ? m[1] + '-' + m[2] : ''; };
  function sbListeOku(S) {
    const nk = x => String(x ?? '').toLocaleLowerCase(tr).replace(/\s+/g, ' ').trim();
    const R = (S || []).map(r => (r || []).map(c => String(c ?? '').replace(/\s+/g, ' ').trim()));
    let bi = -1, K = {};
    for (let i = 0; i < Math.min(R.length, 60) && bi < 0; i++) {
      const k = {};
      R[i].forEach((c, j) => { const t = nk(c); if (!t || t.length > 40) return;
        if (/t\.?\s?c\.?|kimlik|sıra/.test(t)) return;
        if (k.no == null && /(^|\s)(okul\s*)?(no|numara|numarası|öğrenci no)\.?$/.test(t)) k.no = j;
        else if (k.ad == null && /ad[ıi]?\s*(ve\s*)?soyad|öğrenci(nin)?\s*ad|^ad[ıi]?$|^öğrenci$/.test(t)) k.ad = j;
        else if (k.soyad == null && /^soyad/.test(t)) k.soyad = j;
        else if (k.duzey == null && /düzey|seviye|dersin sınıfı|ders sınıfı/.test(t)) k.duzey = j;
        else if (k.ders == null && /ders/.test(t)) k.ders = j;
        else if (k.sube == null && /şube|sınıf/.test(t)) k.sube = j; });
      if (k.no != null && k.ders != null) { bi = i; K = k; }
    }
    if (bi < 0) return { hata: 'Başlık satırı bulunamadı. Listede en az "Okul No" ve "Ders" sütunları olmalı.' };
    const L = [], atla = [];
    for (let i = bi + 1; i < R.length; i++) {
      const r = R[i], no = String(r[K.no] || '').replace(/\D/g, ''); let ders = String(r[K.ders] || '').trim();
      if (!no || !ders || nk(ders) === 'ders') { if ((no || ders) && r.filter(Boolean).length > 1) atla.push(i + 1); continue; }
      let ad = K.ad != null ? r[K.ad] || '' : ''; if (K.soyad != null) ad = (ad + ' ' + (r[K.soyad] || '')).trim();
      let sube = K.sube != null ? r[K.sube] || '' : '', duzey = K.duzey != null ? r[K.duzey] || '' : '';
      if (!duzey && /^(9|10|11|12)(\.?\s*sınıf)?$/i.test(sube.trim())) { duzey = sube; sube = ''; }   // yalnız sayı olan "Sınıf" sütunu dersin düzeyidir
      let dz = (/(9|10|11|12)/.exec(duzey) || [])[1] || '';
      if (!dz) { const m = /^(.*?)\s*[-(]?\s*(9|10|11|12)\s*(\.?\s*sınıf)?\s*\)?$/i.exec(ders); if (m && m[1].trim()) { ders = m[1].trim(); dz = m[2]; } }   // "MATEMATİK 9", "Matematik (10. Sınıf)"
      const o = OGR.find(x => String(x.no) === no);
      L.push({ no, ad: ad || (o ? o.ad : ''), sube: sbSube(sube) || (o ? o.sinif : ''), ders: ders.replace(/\s+/g, ' '), duzey: dz, var: !!o });
    }
    if (!L.length) return { hata: 'Başlık bulundu ama altında okunabilen satır yok.' };
    return { L, atla, kolon: K };
  }
  function sbGruplar(Y, grup) {
    const M = new Map(), adi = new Map();
    for (const x of Y.L) {
      const sinif = grup === 'sube' || !x.duzey ? (x.sube || 'Şubesiz') : x.duzey + '. Sınıf';
      const k = norm(x.ders) + '|' + sinif; if (!adi.has(norm(x.ders))) adi.set(norm(x.ders), x.ders);
      (M.get(k) || M.set(k, { ders: adi.get(norm(x.ders)), sinif, ogr: new Set() }).get(k)).ogr.add(x.no);
    }
    return [...M.values()].sort((a, b) => sinifSira(a.sinif, b.sinif) || a.ders.localeCompare(b.ders, tr));
  }
  function sbYukOnizleme() {
    const Y = SB.yuk; if (!Y) return '';
    if (Y.hata) return `<div class="id-uyari" style="margin-top:10px"><b>Liste okunamadı</b><div>${esc(Y.hata)}</div></div>`;
    const duzeyVar = Y.L.some(x => x.duzey), grup = duzeyVar ? (SB.yukGrup || 'duzey') : 'sube', G = sbGruplar(Y, grup), ogrS = new Set(Y.L.map(x => x.no)).size, yok = [...new Set(Y.L.filter(x => !x.var).map(x => x.no))];
    return `<div class="id-say" style="margin-top:12px"><div><b>${Y.L.length}</b><span>satır</span></div><div><b>${ogrS}</b><span>öğrenci</span></div><div><b>${G.length}</b><span>sınav (ders)</span></div>${Y.atla.length ? `<div><b>${Y.atla.length}</b><span>okunamayan satır</span></div>` : ''}</div>
      ${yok.length ? `<div class="soluk kucuk" style="margin:6px 0">${yok.length} öğrenci Atlas'ın öğrenci listesinde yok (mezun ya da nakil olabilir); listedeki adıyla eklenir.</div>` : ''}
      ${Y.atla.length ? `<div class="soluk kucuk" style="margin:6px 0">Okunamayan satırlar: ${Y.atla.slice(0, 20).join(', ')}${Y.atla.length > 20 ? '…' : ''} (okul numarası ya da ders boş)</div>` : ''}
      ${duzeyVar ? `<span class="id-et">Sınavlar nasıl gruplansın?</span><div class="cipler"><button class="cip ${grup === 'duzey' ? 'secili' : ''}" data-sbyg="duzey">Ders + dersin sınıf düzeyi (ör. Matematik 9. Sınıf)</button><button class="cip ${grup === 'sube' ? 'secili' : ''}" data-sbyg="sube">Ders + öğrencinin şubesi</button></div>` : ''}
      <span class="id-et">Sınava nasıl eklensin?</span><div class="cipler"><button class="cip ${SB.yukMod !== 'degistir' ? 'secili' : ''}" data-sbym="ekle">Mevcut derslere ekle</button><button class="cip ${SB.yukMod === 'degistir' ? 'secili' : ''}" data-sbym="degistir">Ders listesini bununla değiştir</button></div>
      <div class="id-kaydir" style="max-height:340px;margin-top:10px"><table class="ds-tablo"><tr><th>Ders</th><th>${grup === 'sube' ? 'Şube' : 'Düzey'}</th><th>Öğrenci</th></tr>${G.map(g => `<tr><td>${esc(g.ders)}</td><td>${esc(g.sinif)}</td><td>${g.ogr.size}</td></tr>`).join('')}</table></div>
      <div class="dugmeler"><button class="ikincil" data-sb="yukvaz">Vazgeç</button><button class="birincil" data-sb="yukekle">${G.length} dersi ve ${ogrS} öğrenciyi sınava ekle</button></div>`;
  }
  function sbYukKart() {
    return `<div class="kart"><h3 style="margin-top:0">Toplu liste yükle</h3><div class="soluk kucuk" style="margin-bottom:10px">e-Okul'dan indirdiğiniz sorumluluk sınavı listesini seçin (Excel, CSV ya da PDF) ya da tabloyu Excel'den kopyalayıp yapıştırın. Listede Okul No, Adı Soyadı, Sınıfı/Şubesi ve Ders sütunları olmalı; dersin sınıf düzeyi (9, 10…) varsa sınavlar ona göre gruplanır.</div>
      <label class="ikincil" style="display:inline-flex;cursor:pointer">Dosya seç<input type="file" data-sbliste accept=".xlsx,.xls,.csv,.txt,.tsv,.pdf,.html,.htm,.xml,.docx" hidden></label>
      <textarea data-sbyap rows="3" placeholder="ya da Excel'den kopyalayıp buraya yapıştırın" style="width:100%;margin-top:10px;font:13px ui-monospace,monospace"></textarea>
      <div id="sbYukOn">${sbYukOnizleme()}</div></div>`;
  }
  async function sbDosya(ev) {
    const f = ev.target.files && ev.target.files[0]; if (!f) return;
    try { SB.yuk = sbListeOku(await dosyaSatirlar(f)); } catch (e) { SB.yuk = { hata: `${f.name}: okunamadı (${e.message || e})` }; }
    ev.target.value = ''; const k = kok.querySelector('#sbYukOn'); if (k) k.innerHTML = sbYukOnizleme();
  }
  function sbOgrenci(p) {
    const T = SB.taslak; if (!T.sinif) T.sinif = siniflar()[0] || '';
    const ogr = OGR.filter(o => o.sinif === T.sinif).sort((a, b) => (+a.no) - (+b.no)), dersler = sinifDersleri(T.sinif);
    return sbYukKart() + `<div class="kart"><div class="soluk kucuk" style="margin-bottom:8px">Sınıfı seçin, dersi seçin (ders programından gelir ya da yazın), sınava girecek öğrencileri işaretleyip ekleyin.</div>
      <span class="id-et">Sınıf</span><div class="cipler id-sinif">${siniflar().map(s => `<button class="cip ${T.sinif === s ? 'secili' : ''}" style="border-color:${SVR[seviye(s)]}" data-sbsinif="${esc(s)}">${esc(s)}</button>`).join('')}</div>
      <span class="id-et">Ders</span><div class="cipler">${dersler.map(d => `<button class="cip ${T.ders === d ? 'secili' : ''}" data-sbders="${esc(d)}">${esc(d)}</button>`).join('')}</div><input data-sbt="ders" value="${esc(T.ders)}" placeholder="ya da ders adını yazın" style="margin-top:6px;width:min(360px,100%)">
      <span class="id-et">Öğrenciler <small class="soluk">(${T.ogr.size} seçili / ${ogr.length})</small> <button class="bag" data-sb="hepsi">Hepsini seç</button> <button class="bag" data-sb="hicbiri">Temizle</button></span>
      <div class="id-ogr">${ogr.map(o => `<button class="${T.ogr.has(String(o.no)) ? 'secili' : ''}" data-sbogr="${esc(o.no)}"><b>${esc(o.no)}</b>${esc(C.baslik(o.ad))}</button>`).join('') || '<span class="soluk">Bu sınıfta öğrenci yok.</span>'}</div>
      <div class="dugmeler"><button class="birincil" data-sb="ekle">Dersi ve öğrencileri ekle</button></div></div>
      <div class="kart"><h3 style="margin-top:0">Sınava eklenen dersler (${p.atamalar.length})</h3>${p.atamalar.length ? `<table class="ds-tablo"><tr><th>Ders</th><th>Sınıf</th><th>Öğrenci</th><th></th></tr>${p.atamalar.slice().sort((a, b) => sinifSira(a.sinif, b.sinif) || a.ders.localeCompare(b.ders, tr)).map(a => `<tr><td>${esc(a.ders)}</td><td>${esc(a.sinif)}</td><td>${a.ogr.length}</td><td><button class="bag" data-sbadz="${a.id}">Düzenle</button> <button class="bag" style="color:var(--kirmizi)" data-sbasil="${a.id}">Sil</button></td></tr>`).join('')}</table>` : '<div class="soluk">Henüz ders eklenmedi.</div>'}</div>`;
  }
  function sbOgretmen(p) {
    return `<div class="kart"><div class="dugmeler" style="justify-content:flex-start;margin-top:0"><button class="birincil" data-sb="prgogr">Ders programından getir</button><span class="soluk kucuk">Okulun ders programındaki öğretmenler branşlarıyla eklenir; sonra gerekmeyenleri silin.</span></div>
      <div class="id-satir"><input id="sbOgAd" placeholder="Adı soyadı"><input id="sbOgBr" placeholder="Branşı"><button class="ikincil" data-sb="ogekle">Ekle</button></div>
      ${p.ogretmenler.length ? `<table class="ds-tablo" style="margin-top:10px"><tr><th>Adı soyadı</th><th>Branşı</th><th>Görev</th><th></th></tr>${p.ogretmenler.map(o => { const n = p.sinavlar.filter(x => [x.ogretmen, x.komisyon].includes(o.ad) || String(x.gozcu || '').split(',').map(s => s.trim()).includes(o.ad)).length; return `<tr><td>${esc(o.ad)}</td><td>${esc(o.brans)}</td><td>${n || '—'}</td><td><button class="bag" style="color:var(--kirmizi)" data-sbogsil="${o.id}">Sil</button></td></tr>`; }).join('')}</table>` : '<div class="soluk" style="margin-top:8px">Henüz öğretmen yok.</div>'}</div>`;
  }
  function sbTarih(p) {
    return `<div class="kart"><div class="id-say"><div><b>${p.atamalar.length}</b><span>toplam sınav</span></div><div><b>${p.sinavlar.filter(x => x.tarih).length}</b><span>yerleşen</span></div><div><b>${dagitilmamis(p).length}</b><span>dağıtılmamış</span></div></div>
      <div class="id-form"><label>Otomatik hazırlanacak sınav sayısı<input type="number" min="0" data-sbn="otoSayi" value="${p.otoSayi}"><small class="soluk">0: dağıtılmamış hepsi</small></label>
        <div><span class="id-et">Öğrencinin bir gündeki en çok sınavı</span>${[1, 2, 3, 4].map(n => `<button class="cip ${p.gunluk === n ? 'secili' : ''}" data-sbgun="${n}">${n}</button>`).join(' ')}</div>
        <div><span class="id-et">Dağıtım önceliği</span><div class="cipler"><button class="cip ${p.oncelik === 'ogrenci' ? 'secili' : ''}" data-sbonc="ogrenci">Öğrencisi çok olan dersten başla</button><button class="cip ${p.oncelik === 'ders' ? 'secili' : ''}" data-sbonc="ders">Dersi çok olan öğrenciden başla</button></div></div>
        <button class="id-tik ${p.ayniGun ? 'secili' : ''}" data-sbtik="ayniGun"><i></i><span>Farklı seviyelerdeki aynı adlı dersleri aynı güne koy</span></button>
        <button class="id-tik ${p.cakisma ? 'secili' : ''}" data-sbtik="cakisma"><i></i><span>Çakışmaları renkle göster</span></button></div></div>
      <div class="kart"><h3 style="margin-top:0">Oturumlar</h3>${p.oturumlar.length ? `<table class="ds-tablo"><tr><th>#</th><th>Tarih</th><th>Gün</th><th>Saat</th><th>Otomatik</th><th>En çok sınav</th><th></th></tr>${p.oturumlar.slice().sort((a, b) => (a.tarih + a.saat).localeCompare(b.tarih + b.saat)).map((o, i) => `<tr><td>${i + 1}</td><td><input type="date" data-sbo="${o.id}:tarih" value="${esc(o.tarih)}"></td><td>${esc(gunAd(o.tarih))}</td><td><input data-sbo="${o.id}:saat" value="${esc(o.saat)}" placeholder="09:00" style="width:80px"></td><td><button class="id-tik ${o.oto ? 'secili' : ''}" data-sboto="${o.id}"><i></i></button></td><td><input type="number" min="1" data-sbo="${o.id}:enCok" value="${o.enCok}" style="width:70px"></td><td><button class="bag" style="color:var(--kirmizi)" data-sbosil="${o.id}">Sil</button></td></tr>`).join('')}</table>` : '<div class="soluk">Henüz oturum yok.</div>'}
      <div class="dugmeler dg-2"><button class="ikincil" data-sb="otekle" style="margin-right:auto">+ Oturum ekle</button><button class="ikincil" data-sb="kaydet">Kaydet</button><button class="birincil" data-sb="oto">Otomatik sınav hazırla</button></div></div>`;
  }
  function sbListe(p) {
    const K = p.cakisma ? sbCakisma(p) : [], kotu = new Set(K.flatMap(k => k.id)), L = p.sinavlar.slice().sort((a, b) => ((a.tarih || '9') + a.saat).localeCompare((b.tarih || '9') + b.saat) || sinifSira(a.sinif, b.sinif));
    return `<div class="kart"><div class="id-say"><div><b>${p.atamalar.length}</b><span>toplam</span></div><div><b>${p.sinavlar.filter(x => x.tarih).length}</b><span>yerleşen</span></div><div><b>${dagitilmamis(p).length}</b><span>dağıtılmamış</span></div><div><b>${K.length}</b><span>uyarı</span></div></div>
      <div class="dugmeler dg-2" style="justify-content:flex-start;flex-wrap:wrap"><button class="birincil" data-sb="oto">Otomatik sınav hazırla</button><button class="ikincil" data-sb="ogrgoster">Öğrencileri göster</button><button class="ikincil" data-sb="oturumdeg">Oturum değiştir</button><button class="ikincil" data-sb="birlestir">Seçilenleri birleştir</button><button class="ikincil" data-sb="secsil">Seçileni sil</button><button class="ikincil" data-sb="hepsil">Bütün sınavları sil</button><button class="ikincil" data-sb="kilitkaldir">Kilitleri kaldır</button><button class="ikincil" data-sb="kaydet">Kaydet</button></div>
      ${K.length ? `<div class="id-uyari"><b>Çakışma uyarıları</b><ul>${K.map(k => `<li>${esc(k.m)}</li>`).join('')}</ul></div>` : ''}
      <div class="id-kaydir"><table class="ds-tablo id-liste"><tr><th></th><th>Ders</th><th>Sınıf</th><th>Öğr.</th><th>Kod</th><th>Tarih</th><th>Gün</th><th>Saat</th><th>Otr.</th><th>Kilit</th><th>Salon</th></tr>
      ${L.map(x => `<tr class="${x.tarih ? 'yer' : ''} ${kotu.has(x.id) ? 'cak' : ''} ${x.kilit ? 'kilit' : ''}"><td><button class="id-tik ${SB.sec.has(x.id) ? 'secili' : ''}" data-sbsec="${x.id}"><i></i></button></td><td>${esc(x.ders)}</td><td>${esc(x.sinif)}</td><td>${sinavOgr(p, x).length}</td><td><input data-sbx="${x.id}:kod" value="${esc(x.kod)}" style="width:86px" ${x.kilit ? 'disabled' : ''}></td>
        <td><input type="date" data-sbx="${x.id}:tarih" value="${esc(x.tarih)}" ${x.kilit ? 'disabled' : ''}></td><td>${esc(gunAd(x.tarih))}</td><td><input data-sbx="${x.id}:saat" value="${esc(x.saat)}" style="width:66px" ${x.kilit ? 'disabled' : ''}></td><td>${esc(x.oturum)}</td>
        <td><button class="id-tik ${x.kilit ? 'secili' : ''}" data-sbkilit="${x.id}" title="Kilitli sınav otomatik dağıtımda ve toplu silmede değişmez"><i></i></button></td><td><input data-sbx="${x.id}:salon" value="${esc(x.salon)}" style="width:90px" ${x.kilit ? 'disabled' : ''}></td></tr>`).join('')}</table></div>
      ${!L.length ? '<div class="soluk" style="margin-top:8px">Sınav henüz oluşturulmadı. Tarih ve Kurallar\'da oturum ekleyip "Otomatik sınav hazırla"ya basın ya da Tablo\'dan tek tek yerleştirin.</div>' : ''}
      <div class="dugmeler"><button class="ikincil" data-sb="excel">Excel olarak indir</button><button class="birincil" data-sbe="r-takvim">Sınav takvimini önizle →</button></div></div>`;
  }
  function sbTablo(p) {
    const O = p.oturumlar.slice().sort((a, b) => (a.tarih + a.saat).localeCompare(b.tarih + b.saat)), K = p.cakisma ? sbCakisma(p) : [];
    return `<div class="kart"><div class="soluk kucuk">Ders satırında bir oturuma dokununca sınav o gün ve saate yerleşir; yerleşmiş hücreye yeniden dokununca kaldırılır. Kilitli sınav değişmez.</div>
      ${K.length ? `<div class="id-uyari"><b>Çakışma uyarıları</b><ul>${K.map(k => `<li>${esc(k.m)}</li>`).join('')}</ul></div>` : ''}
      ${O.length && p.atamalar.length ? `<div class="id-kaydir"><table class="ds-tablo id-izgara"><tr><th>Ders</th><th>Sınıf</th><th>Öğr.</th>${O.map(o => `<th>${tGos(o.tarih).slice(0, 5)}<br><small>${esc(gunAd(o.tarih).slice(0, 3))} ${esc(o.saat)}</small></th>`).join('')}</tr>
        ${p.atamalar.slice().sort((a, b) => sinifSira(a.sinif, b.sinif) || a.ders.localeCompare(b.ders, tr)).map(a => { const x = p.sinavlar.find(y => y.ders === a.ders && y.sinif === a.sinif); return `<tr><td>${esc(a.ders)}</td><td>${esc(a.sinif)}</td><td>${a.ogr.length}</td>${O.map(o => { const yer = x && x.tarih === o.tarih && x.saat === o.saat; const say = p.sinavlar.filter(y => y.tarih === o.tarih && y.saat === o.saat).length; return `<td><button class="id-hucre ${yer ? 'yer' : ''} ${x && x.kilit ? 'kilit' : ''}" data-sbyer="${a.id}:${o.id}" title="Bu oturumda ${say} sınav">${yer ? '✓' : ''}</button></td>`; }).join('')}</tr>`; }).join('')}</table></div>`
      : `<div class="soluk" style="margin-top:8px">${!O.length ? 'Önce Tarih ve Kurallar\'dan oturum ekleyin.' : 'Önce Öğrenci ve Ders Girişi\'nden ders ekleyin.'}</div>`}
      <div class="dugmeler"><button class="ikincil" data-sbe="tarih">Oturumları düzenle</button><button class="ikincil" data-sb="kaydet">Kaydet</button></div></div>`;
  }
  function sbGorev(p) {
    const ad = p.ogretmenler.map(o => o.ad);
    return `<div class="kart"><div class="soluk kucuk">Her sınav için süre, salon, sınav öğretmeni, komisyon üyesi ve gözcüleri girin (öğretmen adları Öğretmen Girişi'nden önerilir; gözcüleri virgülle ayırın).</div>
      <datalist id="sbOgL">${ad.map(a => `<option value="${esc(a)}">`).join('')}</datalist>
      <div class="id-kaydir"><table class="ds-tablo id-liste"><tr><th>Tarih</th><th>Saat</th><th>Ders</th><th>Sınıf</th><th>Süre</th><th>Salon</th><th>Öğretmen</th><th>Komisyon üyesi</th><th>Gözcüler</th></tr>
      ${p.sinavlar.filter(x => x.tarih).sort((a, b) => (a.tarih + a.saat).localeCompare(b.tarih + b.saat)).map(x => `<tr><td>${tGos(x.tarih)}</td><td>${esc(x.saat)}</td><td>${esc(x.ders)}</td><td>${esc(x.sinif)}</td><td><input data-sbx="${x.id}:sure" value="${esc(x.sure)}" style="width:50px"></td><td><input data-sbx="${x.id}:salon" value="${esc(x.salon)}" style="width:90px"></td><td><input list="sbOgL" data-sbx="${x.id}:ogretmen" value="${esc(x.ogretmen)}"></td><td><input list="sbOgL" data-sbx="${x.id}:komisyon" value="${esc(x.komisyon)}"></td><td><input list="sbOgL" data-sbx="${x.id}:gozcu" value="${esc(x.gozcu)}"></td></tr>`).join('')}</table></div>
      ${!p.sinavlar.some(x => x.tarih) ? '<div class="soluk">Önce sınavları tarihlere yerleştirin.</div>' : ''}<div class="dugmeler"><button class="birincil" data-sb="kaydet">Kaydet</button></div></div>`;
  }
  function sbRapor(p) {
    const r = SB.ekran, ad = (SB_MENU[2][1].find(x => x[0] === r) || [])[1];
    return `<div class="kart"><b>${esc(ad)}</b><div class="soluk kucuk" style="margin:4px 0 10px">Rapor kaydedilmiş sınav ve görev bilgilerinden hazırlanır.</div><div class="dugmeler" style="justify-content:flex-start"><button class="birincil" data-sb="rapor">Önizle / Yazdır</button><button class="ikincil" data-sb="excel">Excel olarak indir</button></div></div>`;
  }
  function sbRaporBelge(p) {
    const r = SB.ekran, Y = p.sinavlar.filter(x => x.tarih).sort((a, b) => (a.tarih + a.saat).localeCompare(b.tarih + b.saat) || sinifSira(a.sinif, b.sinif));
    const ust = `<p style="text-align:center"><b>${esc(p.yil)} EĞİTİM ÖĞRETİM YILI ${esc(p.donem)} DÖNEMİ ${esc(p.tur)} SINAVLARI</b></p>`;
    const imza = `<div class="imza"><div>Nöbetçi Müdür Yardımcısı<br><b>${esc(p.mudurYrd || '')}</b></div><div>Okul Müdürü<br><b>${esc(p.mudur || '')}</b></div></div>`;
    const ogrAd = n => { const o = OGR.find(x => String(x.no) === String(n)) || (p.ogrBilgi || {})[n]; return o && o.ad ? C.baslik(o.ad) : n; };
    if (r === 'r-takvim') return ['Sınav Takvimi', ust + `<table><tr><th>Tarih</th><th>Gün</th><th>Saat</th><th>Ders</th><th>Sınıf</th><th>Öğr.</th><th>Süre</th><th>Salon</th><th>Öğretmen</th><th>Komisyon</th><th>Gözcü</th></tr>${Y.map(x => `<tr><td>${tGos(x.tarih)}</td><td>${esc(gunAd(x.tarih))}</td><td>${esc(x.saat)}</td><td>${esc(x.ders)}</td><td>${esc(x.sinif)}</td><td>${sinavOgr(p, x).length}</td><td>${esc(x.sure)} dk</td><td>${esc(x.salon)}</td><td>${esc(x.ogretmen)}</td><td>${esc(x.komisyon)}</td><td>${esc(x.gozcu)}</td></tr>`).join('')}</table>` + imza, true];
    if (r === 'r-ogrenci') { const nolar = [...new Set(p.atamalar.flatMap(a => a.ogr))].sort((a, b) => (+a) - (+b));
      return ['Öğrenci El Programı', nolar.map(n => { const o = OGR.find(x => String(x.no) === String(n)) || (p.ogrBilgi || {})[n] || {}; const S_ = Y.filter(x => sinavOgr(p, x).includes(n)); return `<div class="sayfa">${ust}<p><b>Öğrenci:</b> ${esc(ogrAd(n))} · <b>Sınıf:</b> ${esc(o.sinif || '')} · <b>No:</b> ${esc(n)}</p><table><tr><th>Tarih</th><th>Gün</th><th>Saat</th><th>Ders</th><th>Salon</th></tr>${S_.map(x => `<tr><td>${tGos(x.tarih)}</td><td>${esc(gunAd(x.tarih))}</td><td>${esc(x.saat)}</td><td>${esc(x.ders)} (${esc(x.sinif)})</td><td>${esc(x.salon)}</td></tr>`).join('') || '<tr><td colspan="5">Yerleşmiş sınavı yok.</td></tr>'}</table><p class="k">Sınava kimlik kartınızla, sınav saatinden en az 10 dakika önce geliniz.</p></div>`; }).join('') || '<p>Öğrenci yok.</p>', false]; }
    const gorev = ad => Y.flatMap(x => [x.ogretmen === ad ? [x, 'Sınav öğretmeni'] : null, x.komisyon === ad ? [x, 'Komisyon üyesi'] : null, String(x.gozcu || '').split(',').map(s => s.trim()).includes(ad) ? [x, 'Gözcü'] : null].filter(Boolean));
    const adlar = [...new Set([...p.ogretmenler.map(o => o.ad), ...Y.flatMap(x => [x.ogretmen, x.komisyon, ...String(x.gozcu || '').split(',').map(s => s.trim())])].filter(Boolean))].sort((a, b) => a.localeCompare(b, tr));
    if (r === 'r-ogretmen') return ['Öğretmen El Programı', adlar.map(a => { const G = gorev(a); if (!G.length) return ''; return `<div class="sayfa">${ust}<p><b>Öğretmen:</b> ${esc(a)}</p><table><tr><th>Tarih</th><th>Gün</th><th>Saat</th><th>Ders / Sınıf</th><th>Salon</th><th>Görevi</th></tr>${G.map(([x, g]) => `<tr><td>${tGos(x.tarih)}</td><td>${esc(gunAd(x.tarih))}</td><td>${esc(x.saat)}</td><td>${esc(x.ders)} (${esc(x.sinif)})</td><td>${esc(x.salon)}</td><td>${g}</td></tr>`).join('')}</table>${imza}</div>`; }).join('') || '<p>Görev atanmamış.</p>', false];
    if (r === 'r-sayi') return ['Öğretmen Görev Sayıları', ust + `<table><tr><th>#</th><th>Öğretmen</th><th>Sınav öğretmeni</th><th>Komisyon üyesi</th><th>Gözcü</th><th>Toplam</th></tr>${adlar.map((a, i) => { const G = gorev(a), s = g => G.filter(x => x[1] === g).length; return `<tr><td>${i + 1}</td><td>${esc(a)}</td><td>${s('Sınav öğretmeni')}</td><td>${s('Komisyon üyesi')}</td><td>${s('Gözcü')}</td><td><b>${G.length}</b></td></tr>`; }).join('')}</table>` + imza, false];
    return ['Öğretmen İmza Sirküsü', ust + `<p>Aşağıda adı geçen öğretmenlerin belirtilen sınavlarda görevlendirildiği tebliğ olunur.</p><table><tr><th>#</th><th>Öğretmen</th><th>Görevleri</th><th style="width:30mm">İmza</th></tr>${adlar.map((a, i) => { const G = gorev(a); return G.length ? `<tr><td>${i + 1}</td><td>${esc(a)}</td><td class="k">${G.map(([x, g]) => `${tGos(x.tarih)} ${esc(x.saat)} ${esc(x.ders)} (${esc(x.sinif)}) – ${g}`).join('<br>')}</td><td></td></tr>` : ''; }).join('')}</table>` + imza, false];
  }
  function sbExcel(p) { indir(`${p.yil}_${p.donem}_${p.tur}`, [['Tarih', 'Gün', 'Saat', 'Ders', 'Sınıf', 'Öğrenci', 'Kod', 'Oturum', 'Süre', 'Salon', 'Öğretmen', 'Komisyon', 'Gözcüler', 'Kilit'], ...p.sinavlar.slice().sort((a, b) => ((a.tarih || '9') + a.saat).localeCompare((b.tarih || '9') + b.saat)).map(x => [tGos(x.tarih), gunAd(x.tarih), x.saat, x.ders, x.sinif, sinavOgr(p, x).length, x.kod, x.oturum, x.sure, x.salon, x.ogretmen, x.komisyon, x.gozcu, x.kilit ? 'evet' : ''])]); }
  async function sbTik(ev) {
    const b = ev.target.closest('button'); if (!b) return false; const d = b.dataset, p = sbP();
    if (d.sbp) { if (SB.degisti && !await onayla('Kaydedilmemiş değişiklikler var. Kaydetmeden başka sınava geçilsin mi?')) return true; SB.W.secili = d.sbp; SB.ekran = 'ana'; SB.sec.clear(); sbCiz(); return true; }
    if (d.sbe) { SB.ekran = d.sbe; sbCiz(); window.scrollTo(0, 0); return true; }
    const k = d.sb;
    if (k === 'yeni') { const x = sbBos(); SB.W.programlar = [x, ...(SB.W.programlar || [])]; SB.W.secili = x.id; SB.ekran = 'bilgi'; SB.degisti = true; sbCiz(); bilgi('Yeni sınav açıldı. Bilgileri girip kaydedin.'); return true; }
    if (k === 'kaydet') { await sbKaydet(); return true; }
    if (!p) return false;
    if (d.sbalan) { p[d.sbalan] = d.v; SB.degisti = true; sbCiz(); return true; }
    if (k === 'sil') { if (!await onayla(`${p.yil} ${p.donem} ${p.tur} sınavı bütün dersleri, oturumları ve görevleriyle silinsin mi?`)) return true; SB.W.programlar = SB.W.programlar.filter(x => x !== p); SB.W.secili = (SB.W.programlar[0] || {}).id || ''; SB.ekran = 'ana'; await sbKaydet('Sınav silindi.'); sbCiz(); return true; }
    if (d.sbyg) { SB.yukGrup = d.sbyg; const k_ = kok.querySelector('#sbYukOn'); if (k_) k_.innerHTML = sbYukOnizleme(); return true; }
    if (d.sbym) { SB.yukMod = d.sbym; const k_ = kok.querySelector('#sbYukOn'); if (k_) k_.innerHTML = sbYukOnizleme(); return true; }
    if (k === 'yukvaz') { SB.yuk = null; sbCiz(); return true; }
    if (k === 'yukekle' && SB.yuk && SB.yuk.L) {
      const Y = SB.yuk, grup = Y.L.some(x => x.duzey) ? (SB.yukGrup || 'duzey') : 'sube', G = sbGruplar(Y, grup), deg = SB.yukMod === 'degistir';
      if (deg && p.atamalar.length && !await onayla(`Sınavdaki ${p.atamalar.length} ders bu listeyle değiştirilsin mi? Listede olmayan derslerin sınav tarihleri de silinir.`)) return true;
      if (deg) p.atamalar = [];
      let yeni = 0, guncel = 0;
      for (const g of G) { const v = p.atamalar.find(a => norm(a.ders) === norm(g.ders) && a.sinif === g.sinif);
        if (v) { v.ogr = [...new Set([...v.ogr, ...g.ogr])]; guncel++; } else { p.atamalar.push({ id: 'a' + uid(), ders: g.ders, sinif: g.sinif, ogr: [...g.ogr] }); yeni++; } }
      if (deg) p.sinavlar = p.sinavlar.filter(x => p.atamalar.some(a => a.ders === x.ders && a.sinif === x.sinif));
      p.ogrBilgi = p.ogrBilgi || {}; for (const x of Y.L) p.ogrBilgi[x.no] = { ad: x.ad, sinif: x.sube };
      const n = new Set(Y.L.map(x => x.no)).size; SB.yuk = null; SB.degisti = true; await sbKaydet(`${yeni} ders eklendi${guncel ? `, ${guncel} ders güncellendi` : ''} · ${n} öğrenci. Kaydedildi.`); sbCiz(); return true; }
    if (d.sbsinif) { SB.taslak.sinif = d.sbsinif; SB.taslak.ogr = new Set(); sbCiz(); return true; }
    if (d.sbders) { SB.taslak.ders = d.sbders; sbCiz(); return true; }
    if (d.sbogr) { const s = SB.taslak.ogr; s.has(d.sbogr) ? s.delete(d.sbogr) : s.add(d.sbogr); b.classList.toggle('secili'); const e_ = b.closest('.kart').querySelector('.id-et small'); if (e_) e_.textContent = `(${s.size} seçili / ${b.parentElement.children.length})`; return true; }
    if (k === 'hepsi' || k === 'hicbiri') { SB.taslak.ogr = new Set(k === 'hepsi' ? OGR.filter(o => o.sinif === SB.taslak.sinif).map(o => String(o.no)) : []); sbCiz(); return true; }
    if (k === 'ekle') { const T = SB.taslak, ders = T.ders.trim(); if (!ders || !T.sinif) { uyar('Ders ve sınıf seçin.'); return true; } if (!T.ogr.size) { uyar('En az bir öğrenci seçin.'); return true; }
      const v = atamaBul(p, ders, T.sinif); if (v) { if (!await onayla(`${ders} (${T.sinif}) zaten ekli. Öğrenci listesi bu seçimle değiştirilsin mi?`)) return true; v.ogr = [...T.ogr]; } else p.atamalar.push({ id: 'a' + uid(), ders, sinif: T.sinif, ogr: [...T.ogr] });
      T.ogr = new Set(); SB.degisti = true; sbCiz(); bilgi(`${ders} (${T.sinif}) eklendi. Kaydetmeyi unutmayın.`); return true; }
    if (d.sbadz) { const a = p.atamalar.find(x => x.id === d.sbadz); Object.assign(SB.taslak, { ders: a.ders, sinif: a.sinif, ogr: new Set(a.ogr) }); sbCiz(); window.scrollTo(0, 0); return true; }
    if (d.sbasil) { const a = p.atamalar.find(x => x.id === d.sbasil); if (!await onayla(`${a.ders} (${a.sinif}) ve varsa sınavı silinsin mi?`)) return true; p.atamalar = p.atamalar.filter(x => x !== a); p.sinavlar = p.sinavlar.filter(x => !(x.ders === a.ders && x.sinif === a.sinif)); SB.degisti = true; sbCiz(); return true; }
    if (k === 'prgogr') { const L = ogretmenler(); let n = 0; L.forEach(o => { if (!p.ogretmenler.some(x => x.ad === o.ad)) { p.ogretmenler.push({ id: 'o' + uid(), ad: o.ad, brans: o.brans }); n++; } }); p.ogretmenler.sort((a, b) => a.ad.localeCompare(b.ad, tr)); SB.degisti = true; sbCiz(); bilgi(`${n} öğretmen eklendi.`); return true; }
    if (k === 'ogekle') { const a = kok.querySelector('#sbOgAd').value.trim(), br = kok.querySelector('#sbOgBr').value.trim(); if (!a) { uyar('Öğretmenin adını yazın.'); return true; } p.ogretmenler.push({ id: 'o' + uid(), ad: a, brans: br }); SB.degisti = true; sbCiz(); return true; }
    if (d.sbogsil) { p.ogretmenler = p.ogretmenler.filter(o => o.id !== d.sbogsil); SB.degisti = true; sbCiz(); return true; }
    if (d.sbgun) { p.gunluk = +d.sbgun; SB.degisti = true; sbCiz(); return true; }
    if (d.sbonc) { p.oncelik = d.sbonc; SB.degisti = true; sbCiz(); return true; }
    if (d.sbtik) { p[d.sbtik] = !p[d.sbtik]; SB.degisti = true; sbCiz(); return true; }
    if (k === 'otekle') { const son = p.oturumlar.slice().sort((a, b) => (a.tarih + a.saat).localeCompare(b.tarih + b.saat)).pop(); p.oturumlar.push({ id: 't' + uid(), tarih: son ? son.tarih : bugun(), saat: son ? (son.saat === '09:00' ? '11:00' : son.saat === '11:00' ? '13:30' : '09:00') : '09:00', oto: true, enCok: 4 }); if (son && son.saat === '13:30') p.oturumlar[p.oturumlar.length - 1].tarih = gunEkle(son.tarih, new Date(son.tarih + 'T12:00:00').getDay() === 5 ? 3 : 1); SB.degisti = true; sbCiz(); return true; }
    if (d.sboto) { const o = p.oturumlar.find(x => x.id === d.sboto); o.oto = !o.oto; SB.degisti = true; sbCiz(); return true; }
    if (d.sbosil) { const o = p.oturumlar.find(x => x.id === d.sbosil), n = p.sinavlar.filter(x => x.tarih === o.tarih && x.saat === o.saat).length; if (n && !await onayla(`Bu oturumda ${n} sınav var; oturum silinince bu sınavların tarihi boşalır. Devam edilsin mi?`)) return true; p.sinavlar.forEach(x => { if (x.tarih === o.tarih && x.saat === o.saat && !x.kilit) { x.tarih = ''; x.saat = ''; x.oturum = ''; } }); p.oturumlar = p.oturumlar.filter(x => x !== o); SB.degisti = true; sbCiz(); return true; }
    if (k === 'oto') { const m = sbOtomatik(p); SB.degisti = true; SB.ekran = 'liste'; sbCiz(); bilgi(m); return true; }
    if (d.sbsec) { SB.sec.has(d.sbsec) ? SB.sec.delete(d.sbsec) : SB.sec.add(d.sbsec); b.classList.toggle('secili'); return true; }
    if (d.sbkilit) { const x = p.sinavlar.find(y => y.id === d.sbkilit); x.kilit = !x.kilit; SB.degisti = true; sbCiz(); return true; }
    const secili = () => p.sinavlar.filter(x => SB.sec.has(x.id));
    if (k === 'ogrgoster') { const x = secili()[0]; if (!x) { uyar('Önce bir sınavın kutusunu işaretleyin.'); return true; } const L = sinavOgr(p, x).map(n => { const o = OGR.find(y => String(y.no) === String(n)); return `${n} ${o ? C.baslik(o.ad) : ''}`; }); uyar(`${x.ders} (${x.sinif}) · ${L.length} öğrenci\n\n${L.join('\n') || 'Öğrenci seçilmemiş.'}`); return true; }
    if (k === 'oturumdeg') { const x = secili()[0]; if (!x) { uyar('Önce bir sınavın kutusunu işaretleyin.'); return true; } if (x.kilit) { uyar('Kilitli sınavın oturumu değiştirilemez.'); return true; }
      const O = p.oturumlar.slice().sort((a, b) => (a.tarih + a.saat).localeCompare(b.tarih + b.saat));
      C.pencereAc(`<h2 style="margin-top:0">${esc(x.ders)} (${esc(x.sinif)}) · oturum seçin</h2><div class="cipler">${O.map((o, i) => `<button class="cip ${o.tarih === x.tarih && o.saat === x.saat ? 'secili' : ''}" data-sbot="${o.id}">${i + 1}. ${tGos(o.tarih)} ${esc(gunAd(o.tarih).slice(0, 3))} ${esc(o.saat)} <small>(${p.sinavlar.filter(y => y.tarih === o.tarih && y.saat === o.saat).length})</small></button>`).join('') || '<span class="soluk">Oturum yok.</span>'}</div>`);
      document.getElementById('pencereIcerik').onclick = e2 => { const c = e2.target.closest('[data-sbot]'); if (!c) return; const o = p.oturumlar.find(z => z.id === c.dataset.sbot); x.tarih = o.tarih; x.saat = o.saat; x.oturum = String(O.indexOf(o) + 1); SB.degisti = true; C.pencereKapat(); sbCiz(); }; return true; }
    if (k === 'birlestir') { const L = secili().filter(x => !x.kilit); if (L.length < 2) { uyar('Birleştirmek için en az iki kilitsiz sınav seçin.'); return true; } const ilk = L.find(x => x.tarih) || L[0]; L.forEach(x => { x.tarih = ilk.tarih; x.saat = ilk.saat; x.oturum = ilk.oturum; }); SB.sec.clear(); SB.degisti = true; sbCiz(); bilgi(`${L.length} sınav aynı oturuma alındı.`); return true; }
    if (k === 'secsil') { const L = secili().filter(x => !x.kilit); if (!L.length) { uyar('Silinecek kilitsiz sınav seçin.'); return true; } if (!await onayla(`${L.length} sınavın tarih ve görev bilgisi silinsin mi? (Ders ve öğrenci listesi kalır.)`)) return true; p.sinavlar = p.sinavlar.filter(x => !L.includes(x)); SB.sec.clear(); SB.degisti = true; sbCiz(); return true; }
    if (k === 'hepsil') { if (!await onayla('Kilitli olmayan bütün sınavların tarih ve görev bilgisi silinsin mi? (Ders ve öğrenci listeleri kalır.)')) return true; p.sinavlar = p.sinavlar.filter(x => x.kilit); SB.sec.clear(); SB.degisti = true; sbCiz(); return true; }
    if (k === 'kilitkaldir') { p.sinavlar.forEach(x => { x.kilit = false; }); SB.degisti = true; sbCiz(); return true; }
    if (d.sbyer) { const [ai, oi] = d.sbyer.split(':'), a = p.atamalar.find(x => x.id === ai), o = p.oturumlar.find(x => x.id === oi); let x = p.sinavlar.find(y => y.ders === a.ders && y.sinif === a.sinif);
      if (x && x.kilit) { uyar('Kilitli sınavın oturumu değiştirilemez.'); return true; }
      const O = p.oturumlar.slice().sort((q, w) => (q.tarih + q.saat).localeCompare(w.tarih + w.saat));
      if (x && x.tarih === o.tarih && x.saat === o.saat) { x.tarih = ''; x.saat = ''; x.oturum = ''; }
      else { if (!x) { x = { id: 'x' + uid(), kod: 'SNV-' + String(p.sinavlar.length + 1).padStart(3, '0'), ders: a.ders, sinif: a.sinif, sure: '40', salon: '', ogretmen: '', komisyon: '', gozcu: '', kilit: false }; p.sinavlar.push(x); } x.tarih = o.tarih; x.saat = o.saat; x.oturum = String(O.indexOf(o) + 1); }
      SB.degisti = true; sbCiz(); return true; }
    if (k === 'excel') { sbExcel(p); return true; }
    if (k === 'rapor') { const [ad, govde, yatay] = sbRaporBelge(p); belgeGoster(belgeKabuk(ad, govde, yatay), `${ad} · ${p.tur}`, yatay); return true; }
    return false;
  }
  function sbGirdi(ev) {
    const t = ev.target, d = t.dataset, p = sbP(); if (!p) return;
    if (d.sbg) { p[d.sbg] = t.value; SB.degisti = true; }
    if (d.sbt) { SB.taslak[d.sbt] = t.value; }
    if (t.dataset && 'sbyap' in t.dataset) { clearTimeout(SB._yt); SB._yt = setTimeout(() => { const m = t.value; SB.yuk = m.trim() ? sbListeOku(m.split(/\r?\n/).map(x => x.split(x.includes('\t') ? '\t' : x.includes(';') ? ';' : ','))) : null; const k_ = kok.querySelector('#sbYukOn'); if (k_) k_.innerHTML = sbYukOnizleme(); }, 350); }
    if (d.sbn) { p[d.sbn] = Math.max(0, +t.value || 0); SB.degisti = true; }
    if (d.sbo) { const [i, a] = d.sbo.split(':'), o = p.oturumlar.find(x => x.id === i), eski = { tarih: o.tarih, saat: o.saat }; o[a] = a === 'enCok' ? Math.max(1, +t.value || 1) : t.value; if (a !== 'enCok') p.sinavlar.forEach(x => { if (x.tarih === eski.tarih && x.saat === eski.saat) { x.tarih = o.tarih; x.saat = o.saat; } }); SB.degisti = true; }
    if (d.sbx) { const [i, a] = d.sbx.split(':'), x = p.sinavlar.find(y => y.id === i); if (x && !x.kilit) { x[a] = t.value; SB.degisti = true; } }
  }

  // ================================================================ 2) TELAFİ SINAVI
  const TF = { P: null, anahtar: '', bas: null, degisti: false };
  const tfBosSlot = n => ({ no: n, ders: n, s9: '', s10: '', s11: '', s12: '', sen9: '', sen10: '', sen11: '', sen12: '', yer: '' });
  const tfBosGun = t => ({ tarih: t || '', slot: [tfBosSlot(1), tfBosSlot(2), tfBosSlot(3)] });
  const dinMi = s => ['din kulturu', 'peygamberimizin hayati', 'kur an i kerim', 'kuran i kerim', 'temel dini bilgiler'].some(k => norm(s).includes(k));
  const sonrakiPzt = () => { const d = new Date(); d.setHours(12); d.setDate(d.getDate() + (((8 - d.getDay()) % 7) || 7)); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  async function telafi(yil, donem) {
    yil = yil || (TF.P && TF.P.yil) || egitimYili(); donem = donem || (TF.P && TF.P.donem) || '1. Dönem'; TF.anahtar = `telafi:${yil}:${donem}`;
    kok.innerHTML = '<div class="soluk">Yükleniyor…</div>';
    try { TF.P = (await oku(TF.anahtar)) || { yil, donem, baslik: 'Telafi Sınavları Takvimi', durum: 'GÜNCEL', mudur: MUDUR, gunler: [] }; } catch (e) { kok.innerHTML = bas('Telafi Sınavı') + `<div class="kart">${kurulumHata(e)}</div>`; return; }
    if (!TF.bas) TF.bas = sonrakiPzt(); TF.degisti = false; const _tm = tfTemizle(TF.P); if (_tm) TF.degisti = true; try { TF.tk = await C.takvimAl(); } catch (e) { TF.tk = null; }
    try { const { data: tg } = await C.sb.from('umal_ayarlar').select('deger').eq('anahtar', 'telafi_gorev').maybeSingle(); TF.gorev = ((tg && tg.deger ? JSON.parse(tg.deger) : null) || {}).oturum || {}; } catch (e) { TF.gorev = {}; }   // K-716cs: görevliler (gözcü / sorumlu)
    let _bo = 0; for (const g of TF.P.gunler) for (const s_ of g.slot) if (!String(s_.yer || '').trim() && tfBedenYaz(s_, g.tarih)) _bo++;   // K-649: boş sınav yerlerine beden eğitimi sınıfları
    if (_bo) TF.degisti = true; tfCiz(); if (_bo) bilgi(`${_bo} oturumun boş sınav yerine, o saatte beden eğitimi dersinde olan sınıflar yazıldı. Kontrol edip Kaydet'e basın.`, 'yesil');
    if (!TF.P.gunler.length && geri && geri.otoAktar) { await tfAktar(); bilgi('Sınav takvimindeki sınavlar telafi haftasına aktarıldı. Tarihleri, saatleri ve yerleri düzenleyip kaydedin.', 'yesil'); }   // K-635
  }
  function tfUyari() { return []; }   // K-636: din dersleri aynı gün kuralı kaldırıldı (idarenin isteği)
  function tfCiz() {
    const P = TF.P, U = tfUyari();
    kok.innerHTML = bas('Telafi Sınavı', 'Sınav takvimindeki dersleri telafi günlerine aktarın; her güne istediğiniz kadar sınav ekleyip çıkarın, tarihleri ve sınav yerlerini düzenleyip afişini yazdırın.', '<button class="ikincil" data-tf="beden">Beden eğitimi sınıflarını sınav yerine yaz</button><button class="ikincil" data-tf="otoata">Görevlileri otomatik ata</button><button class="ikincil" data-tf="afis">Afişi önizle / yazdır</button><button class="birincil" data-tf="kaydet">Kaydet</button>') +
      `<div class="kart id-form"><label>Eğitim öğretim yılı<input data-tfm="yil" value="${esc(P.yil)}"></label><div><span class="id-et">Dönem</span><div class="cipler">${['1. Dönem', '2. Dönem'].map(d => `<button class="cip ${P.donem === d ? 'secili' : ''}" data-tfdonem="${d}">${d}</button>`).join('')}</div></div>
        <label>Başlık<input data-tfm="baslik" value="${esc(P.baslik)}"></label><div><span class="id-et">Üst bant</span><div class="cipler">${['GÜNCEL', 'TASLAK', 'REVİZE'].map(d => `<button class="cip ${P.durum === d ? 'secili' : ''}" data-tfdurum="${d}">${d}</button>`).join('')}</div></div><label>Okul müdürü<input data-tfm="mudur" value="${esc(P.mudur)}"></label><label class="genis">Bilgi notu (afişte tablonun altında)<textarea data-tfm="bilgi" rows="3" placeholder="Ör. Öğrenciler sınavdan 10 dakika önce sınav yerinde olmalıdır.">${esc(P.bilgi || '')}</textarea></label></div>
      <div class="kart"><div class="id-satir dg-es" style="align-items:flex-end"><label class="id-et" style="display:flex;flex-direction:column;gap:4px">Telafi haftasının pazartesi tarihi<input type="date" data-tfbas="1" value="${esc(TF.bas)}"></label><label class="id-et" style="display:flex;flex-direction:column;gap:4px">Günde sınav<input type="number" min="1" max="8" data-tfgs="1" value="${TF.gs || 3}" style="width:80px"></label><button class="birincil" data-tf="aktar">Sınav takviminden aktar</button><button class="ikincil" data-tf="gunekle">+ Bir sınav günü ekle</button><button class="ikincil" data-tf="yilac">Seçili yılı / dönemi aç</button></div>
        <div class="soluk kucuk" style="margin-top:6px">Aktarım, panelin Sınav Takvimi'ndeki ortak sınavları seçtiğiniz sayıda sırayla iş günlerine (hafta sonu atlanır) yerleştirir; sınırlama yoktur. Sonra her oturumda dersleri, ders saatini ve sınav yerini elle düzenleyebilirsiniz.</div></div>
      ${(() => { if (!P.gunler.length || !siniflar().length) return ''; const Y = SV.map(v => { const V = new Set(P.gunler.flatMap(g => g.slot.flatMap(s_ => String(s_['s' + v] || '').split('\n').map(l => dersAn(satirDers(l)))))); const E = [...telafiDersleri(v).entries()].filter(([d]) => !V.has(dersAn(d)));
          return E.length ? `<b>${v}. sınıflar:</b> ${E.map(([d, S]) => `${esc(d)} (${[...S].sort(sinifSira).map(z => z.split('-')[1]).join(', ')})`).join(', ')}` : ''; }).filter(Boolean);   // K-668: son kontrol ders programıyla (hedef temelli vb. sayılmaz)
        return Y.length ? `<div class="id-uyari"><b>Ders programında olup telafide olmayan dersler</b> (sınavı yapılmayan ve hedef temelli dersler sayılmaz):<br>${Y.join('<br>')}</div>` : '<div class="id-uyari" style="border-color:#16a34a">✓ Ders programındaki sınavlı derslerin hepsi telafide.</div>'; })()}
      ${(() => { if (!TF.tk || !P.gunler.length) return ''; const E = tfEksikler(TF.tk); return E.length ? `<div class="id-uyari"><b>Sınav takviminde olup telafide olmayan ${E.length} ders:</b> ${E.slice(0, 14).map(z => `${esc(z.v)}. sınıf ${esc(z.d)}${z.S.length ? ' (' + esc(z.S.map(k => k.split('-')[1]).join(', ')) + ')' : ''}`).join(' · ')}${E.length > 14 ? ' …' : ''}<div style="margin-top:8px"><button class="birincil id-mini" data-tf="eksik">Eksikleri ekle</button> <span class="soluk kucuk">Yeni gün(ler)e eklenir; sonra yerlerini düzenleyin.</span></div></div>` : `<div class="soluk kucuk" style="margin:6px 2px">✓ Sınav takvimindeki bütün dersler telafi programında var.</div>`; })()}
      ${U.length ? `<div class="id-uyari"><b>Din kültürü ve seçmeli din dersleri aynı tarihte olmalı.</b><ul>${U.map(([v, T]) => `<li>${v}. sınıflar: ${T.map(tGos).join(', ')}</li>`).join('')}</ul></div>` : ''}
      ${P.gunler.map((g, gi) => `<div class="kart id-tfgun"><div class="id-satir"><b style="font-size:16px">${gi + 1}. gün</b><input type="date" data-tfg="${gi}" value="${esc(g.tarih)}"><span class="soluk">${esc(gunAd(g.tarih))}</span><button class="bag" style="color:var(--kirmizi);margin-left:auto" data-tfgsil="${gi}">Bu günü sil</button><button class="bag" data-tfsek="${gi}">+ Sınav ekle</button></div>
        ${g.slot.map((s, si) => `<div class="id-tfslot"><div class="id-satir"><b>${s.no}. Sınav</b><span class="soluk kucuk">Ders saati</span>${[1, 2, 3, 4, 5, 6, 7, 8].map(n => `<button class="cip mini ${s.ders === n ? 'secili' : ''}" data-tfds="${gi}:${si}:${n}">${n}</button>`).join('')}<button class="bag" data-tfprg="${gi}:${si}">Ders programından getir</button><button class="bag" style="color:var(--kirmizi)" data-tfssil="${gi}:${si}">Sınavı sil</button></div>
          ${(() => { const o = (TF.gorev || {})[g.tarih + '|' + parseInt(s.ders, 10)] || {}, G = (o.gozcu || []).map(z => C.baslik(z.ad)), S = (o.sorumlu || []).map(z => C.baslik(z.ad) + ' (' + C.baslik(z.ders) + ')');
            return `<div class="id-tfgor"><button class="ikincil kucuk" data-tfsgor="${gi}:${si}">${G.length || S.length ? 'Görevlileri değiştir' : '+ Görevli seç (gözcü · sınav sorumlusu)'}</button><span class="kucuk">${G.length ? `<b>Gözcü:</b> ${esc(G.join(', '))}` : '<span class="soluk">Gözcü yok</span>'}${S.length ? ` · <b>Sorumlu:</b> ${esc(S.join(', '))}` : ''}</span></div>`; })()}
          <div class="id-tfsv">${SV.map(v => { return `<div style="--sv:${SVR[v]}"><span class="id-svno">${v}</span><textarea rows="${Math.max(2, String(s['s' + v] || '').split('\n').reduce((t, z) => t + Math.max(1, Math.ceil(z.length / 30)), 0))}" data-tfs="${gi}:${si}:s${v}" placeholder="${v}. sınıflar: ders (sınıflar)">${esc(s['s' + v])}</textarea>
            <div class="id-tfders"><button class="bag" data-tfsec="${gi}:${si}:${v}">Ders seç</button></div>${oyssDers(s['s' + v], v) || String(s['sen' + v] || '').trim() ? `<input data-tfs="${gi}:${si}:sen${v}" value="${esc(s['sen' + v])}" placeholder="OYSS senaryosu">` : ''}</div>`; }).join('')}</div>
          <input data-tfs="${gi}:${si}:yer" value="${esc(s.yer)}" placeholder="Sınav yeri (ör. 9-A sınıfı / Konferans salonu)" style="width:100%;margin-top:6px">${(() => { const B = tfBedenSiniflar(g.tarih, s.ders); return `<div class="soluk kucuk" style="margin-top:4px">${B.length ? `Bu saatte beden eğitimi dersinde olan (boş) sınıflar: <b>${esc(B.join(', '))}</b>` : 'Bu saatte beden eğitimi dersi olan sınıf yok.'}</div>`; })()}</div>`).join('')}</div>`).join('') || '<div class="kart soluk">Henüz sınav günü yok. "Sınav takviminden aktar" ya da "+ Bir sınav günü ekle".</div>'}
      <div id="idBilgi" class="id-bilgi"></div>`;
  }
  // K-638: bir takvim sınavını seviye seviye, şube şube telafi satırına yazar (her ders kendi şubeleriyle)
  function tfSeviyeSatir(tk, x) { const sb_ = ((tk.subeler || []).find(y => y.tarih === x.tarih && y.ders === x.ders) || {}).subeler || {}, R = {};
    for (const v of SV) { const ders = {}; Object.entries(sb_).filter(([k]) => seviye(k) === v).forEach(([k, d]) => String(d).split(' / ').map(z => z.trim()).filter(Boolean).forEach(z => { (ders[z] = ders[z] || []).push(k); }));
      if (!Object.keys(ders).length && (x.siniflar || {})[v]) String(x.siniflar[v]).split(' / ').map(z => z.trim()).filter(Boolean).forEach(z => { ders[z] = []; });
      const L = Object.entries(ders).map(([d, S]) => ({ d, S: [...new Set(S)].sort(sinifSira) })); if (L.length) R[v] = L; }
    return R; }
  function tfDoldur(s, tk, x) { const R = tfSeviyeSatir(tk, x);
    for (const v of SV) { if (R[v]) s['s' + v] = [...new Set([...s['s' + v].split('\n').filter(Boolean), ...R[v].map(({ d, S }) => S.length ? `${d} (${S.join(', ')})` : d)])].join('\n');
      const sn = (x.senaryo || {})[v]; if (sn && !s['sen' + v].includes(sn)) s['sen' + v] = [s['sen' + v], sn].filter(Boolean).join(', '); } }
  // takvimde olup telafide yazılı olmayan ders–seviye çiftleri
  const dAn = a => dersAn(a);
  function tfEksikler(tk) { const E = []; const var_ = v => new Set(TF.P.gunler.flatMap(g => g.slot.flatMap(s => String(s['s' + v] || '').split('\n').map(l => dAn(l.replace(/\s*\([^)]*\)\s*$/, ''))))));
    for (const x of tk.sinavlar || []) { const R = tfSeviyeSatir(tk, x); for (const v of SV) { const V = var_(v); for (const { d, S } of R[v] || []) if (!V.has(dAn(d))) E.push({ x, v, d, S }); } }
    return E; }
  async function tfAktar() {
    const tk = TF.tk = await C.takvimAl(), L = (tk.sinavlar || []).slice().sort((a, b) => (a.tarih + a.ders).localeCompare(b.tarih + b.ders, tr, { numeric: true }));
    if (!L.length) { uyar('Sınav takviminde aktarılacak sınav yok.'); return; }
    if (TF.P.gunler.length && !await onayla('Mevcut telafi programı bu aktarımla değiştirilsin mi?')) return;
    const gs = Math.max(1, Math.min(8, +TF.gs || 3)), G = []; let t = TF.bas;
    for (let i = 0; i < Math.ceil(L.length / gs); i++) { while ([0, 6].includes(new Date(t + 'T12:00:00').getDay())) t = gunEkle(t, 1); const n = Math.min(gs, L.length - i * gs); G.push({ tarih: t, slot: Array.from({ length: n }, (_, k) => tfBosSlot(k + 1)) }); t = gunEkle(t, 1); }
    L.forEach((x, i) => tfDoldur(G[Math.floor(i / gs)].slot[i % gs], tk, x));
    TF.P.gunler = G; tfBedenHepsi(); TF.degisti = true; tfCiz();
    bilgi(`${L.length} sınav ${G.length} güne aktarıldı (günde en çok ${gs}). Gün ve sınav ekleyip çıkarabilir, tarihleri ve yerleri düzenleyebilirsiniz.`, 'yesil');
  }
  // K-649: telafi oturumunun saatinde beden eğitimi dersi olan (boşalan) sınıflar → sınav yeri
  function tfBedenSiniflar(tarih, saat) { if (!tarih) return []; const gun = (new Date(tarih + 'T12:00:00').getDay() + 6) % 7; if (gun > 4) return [];
    return siniflar().filter(sn => { const h = (((PRG && PRG.siniflar) || {})[sn] || {})[`${gun}-${saat}`]; return h && h.ders && /beden|spor/.test(norm(h.ders)); }).sort(sinifSira); }
  function tfBedenYaz(s, tarih) { const S = tfBedenSiniflar(tarih, s.ders); if (!S.length) return 0;
    const eski = String(s.yer || '').split(',').map(z => z.trim()).filter(Boolean).filter(z => !/^\d+-[A-ZÇĞİÖŞÜ]( sınıfı)?$/.test(z));
    s.yer = [...S, ...eski].join(', '); return S.length; }
  function tfBedenHepsi() { let n = 0, o = 0; for (const g of TF.P.gunler) for (const s of g.slot) { const k = tfBedenYaz(s, g.tarih); if (k) { n += k; o++; } }
    return [n, o]; }
  function tfPrg(gi, si) {
    const g = TF.P.gunler[gi], s = g.slot[si]; if (!g.tarih) { uyar('Önce sınav gününün tarihini seçin.'); return; }
    const gun = (new Date(g.tarih + 'T12:00:00').getDay() + 6) % 7; if (gun > 4) { uyar('Hafta sonu için ders programı yok.'); return; }
    let n = 0;
    for (const v of SV) { const D_ = {}; for (const sn of siniflar().filter(x => seviye(x) === v)) { const h = (((PRG && PRG.siniflar) || {})[sn] || {})[`${gun}-${s.ders}`]; if (h && h.ders && !sinavsizDers(h.ders)) { const ad = (Object.keys(D_).find(z => dersAn(z) === dersAn(h.ders))) || h.ders; (D_[ad] = D_[ad] || []).push(sn); n++; } }
      s['s' + v] = Object.entries(D_).map(([d, S]) => `${d} (${S.join(', ')})`).join('\n'); }
    if (!n) { uyar(`${gunAd(g.tarih)} ${s.ders}. ders için ders programında kayıt yok.`); return; }
    TF.degisti = true; tfCiz(); bilgi(`${gunAd(g.tarih)} ${s.ders}. dersin dersleri getirildi; kontrol edip düzenleyin.`);
  }
  function tfDersSec(gi, si, v) {
    const s = TF.P.gunler[gi].slot[si], M = telafiDersleri(v), kul = d => TF.P.gunler.some((g, a) => g.slot.some((x, b) => x['s' + v].split('\n').some(l => dersAn(satirDers(l)) === dersAn(d))));
    const L = [...M.entries()].filter(([d]) => !kul(d)).sort((a, b) => a[0].localeCompare(b[0], tr));
    C.pencereAc(`<h2 style="margin-top:0">${v}. sınıflar · ${s.no}. sınav için ders</h2><div class="soluk kucuk" style="margin-bottom:8px">Ders programındaki ${v}. sınıf dersleri; başka oturuma yazılmış olanlar gösterilmez. Seçtiğiniz ders hücrenin sonuna eklenir.</div><div class="cipler">${L.map(([d, S]) => `<button class="cip" data-tfd="${esc(d)}">${esc(d)} <small>(${S.size})</small></button>`).join('') || '<span class="soluk">Uygun ders yok.</span>'}</div>`);
    document.getElementById('pencereIcerik').onclick = e => { const b = e.target.closest('[data-tfd]'); if (!b) return; const d = b.dataset.tfd, S = [...M.get(d)].sort(sinifSira); s['s' + v] = [...s['s' + v].split('\n').filter(Boolean), `${d} (${S.join(', ')})`].join('\n'); TF.degisti = true; C.pencereKapat(); tfCiz(); };
  }
  // K-639: telafi afişi tek sayfa (yatay A4'e sığdırılır), ızgara çizgili; ders adı kalın, şubeler küçük ve ince
  function tfAfis() {
    const P = TF.P, G = P.gunler.filter(g => g.slot.length).slice().sort((a, b) => a.tarih.localeCompare(b.tarih));
    const satir = l => { const m = /^(.*?)\s*\(([^)]*)\)\s*$/.exec(l); return m ? `<div class="tf-d"><b>${esc(m[1])}</b><span>${esc(m[2])}</span></div>` : `<div class="tf-d"><b>${esc(l)}</b></div>`; };
    const hucre = (s, v) => String(s['s' + v] || '').split('\n').filter(z => z.trim()).map(satir).join('') + (s['sen' + v] ? `<div class="tf-sen">Senaryo: ${esc(s['sen' + v])}</div>` : '');
    const css = `<style>.tf-afis{transform-origin:top left}.tf-afis .tf-ust{text-align:center;color:#13305a;font-size:10.5pt;font-weight:800;margin:0 0 2.5mm;letter-spacing:.3px}.tf-afis .tf-ust span{border:.35mm solid #13305a;border-radius:1mm;padding:0 2mm;margin-left:2mm;font-size:9pt}
.tf-afis table{width:100%;border-collapse:collapse;table-layout:fixed;margin:0;font-size:8.6pt}.tf-afis th{background:#13305a;color:#fff;padding:1.6mm 1.4mm;font-size:7.8pt;text-align:center;border:.35mm solid #0b2142;line-height:1.15}
.tf-afis td{border:.35mm solid #8fa3bf;padding:1.2mm 1.6mm;vertical-align:middle;background:#fff!important}.tf-afis td.c{text-align:center;font-weight:700;color:#13305a}.tf-afis td.t{background:#eef4fb!important;text-align:center;font-weight:800;color:#13305a}.tf-afis td.t small{display:block;font-weight:600;font-size:7.6pt;color:#3d5576}
.tf-afis tr.gun-ilk td{border-top:.7mm solid #13305a}.tf-d{line-height:1.2;margin:.5mm 0}.tf-d b{font-weight:800;color:#0d1726;font-size:8.8pt}.tf-d span{display:block;font-weight:300;font-size:6.8pt;color:#4a5d78;letter-spacing:.1px}.tf-sen{font-size:6.8pt;color:#9a4a0b;margin-top:.6mm}
.tf-afis .imza{margin:5mm 6mm 0}.tf-bilgi{margin:4mm 0 0;padding:3.2mm 4.5mm;border:.6mm solid #0e7490;border-left:2.4mm solid #0e7490;border-radius:2mm;background:#e3f6fa;font-size:11.5pt;font-weight:600;line-height:1.45;color:#0b1f3a;break-inside:avoid}.tf-bilgi b{display:block;font-size:9.5pt;font-weight:800;color:#0e5a7a;letter-spacing:.06em;margin-bottom:1.2mm}.bant{padding:5mm 12mm 4.5mm!important}.bant img{width:12mm!important;height:12mm!important}.bant h1{font-size:14pt!important;margin:.5mm 0!important}.bant .okul{font-size:8pt!important}.bant .alt{font-size:8.5pt!important}.id-belge{padding:4mm 10mm 0!important}
/* K-669: canlı ve okunaklı tablo · K-671: hücre zemini beyaz, tarih/gün açık zemin koyu yazı */
.tf-afis table{font-size:9.6pt}.tf-afis th{font-size:8.6pt;padding:2mm 1.4mm;letter-spacing:.3px}.tf-afis th.sv9{background:#0e7490}.tf-afis th.sv10{background:#15803d}.tf-afis th.sv11{background:#7e22ce}.tf-afis th.sv12{background:#c2410c}
.tf-afis td{border:.35mm solid #475569;padding:1.6mm 1.8mm}.tf-afis td.sv{background:#fff!important}
.tf-afis td.t{background:#e6edf7!important;color:#0b1f3a;font-size:10.5pt}.tf-afis td.c{font-size:9pt;color:#0b1f3a}.tf-afis td.yer{font-weight:700;color:#0b1f3a;font-size:8.6pt}.tf-afis tr.gun-ilk td{border-top:1mm solid #0b1f3a}
.tf-d{margin:.8mm 0}.tf-d b{font-size:10pt;color:#000;font-weight:800}.tf-d span{font-weight:500;font-size:8pt;color:#334155}.tf-sen{font-size:7.6pt;font-weight:700;color:#b45309}
.tf-afis .tf-ust{font-size:12pt}.tf-gv{line-height:1.15;margin:.6mm 0}.tf-gv b{display:block;font-size:8.4pt;font-weight:800;color:#0b1f3a}.tf-gv span{display:block;font-size:6.8pt;font-weight:600;color:#475569}@media print{.tf-afis th,.tf-afis td{-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style>`;
    // K-959: görevli öğretmenler (gözcü + sınav sorumlusu) atanmışsa afişte ayrı sütun
    const gvL = (g, s) => { const o = (TF.gorev || {})[g.tarih + '|' + parseInt(s.ders, 10)] || {}, L = [];
      (o.gozcu || []).forEach(z => { if (z && z.ad && !L.some(q => q.ad === z.ad)) L.push({ ad: z.ad, not: 'Gözcü' }); });
      (o.sorumlu || []).forEach(z => { if (!z || !z.ad) return; const q = L.find(q => q.ad === z.ad); if (q) { if (q.not === 'Gözcü') q.not = 'Gözcü · ' + (z.ders || ''); } else L.push({ ad: z.ad, not: z.ders || '' }); }); return L; };
    const GV = G.some(g => g.slot.some(s => gvL(g, s).length));
    const gvHucre = (g, s) => gvL(g, s).map(z => `<div class="tf-gv"><b>${esc(C.baslik(z.ad))}</b>${z.not ? `<span>${esc(z.not)}</span>` : ''}</div>`).join('');
    const sut = '<colgroup><col style="width:9%"><col style="width:6.5%"><col style="width:6%"><col style="width:5.5%"><col><col><col><col><col style="width:9%">' + (GV ? '<col style="width:12%">' : '') + '</colgroup>';
    const govde = css + `<div class="tf-afis"><div class="tf-ust">${esc(P.yil)} EĞİTİM ÖĞRETİM YILI ${esc(P.donem.toLocaleUpperCase(tr))} ${esc(P.baslik.toLocaleUpperCase(tr))}<span>${esc(P.durum)}</span></div>
      <table>${sut}<thead><tr><th>TARİH</th><th>GÜN</th><th>SINAV</th><th>DERS<br>SAATİ</th><th class="sv9">9. SINIFLAR</th><th class="sv10">10. SINIFLAR</th><th class="sv11">11. SINIFLAR</th><th class="sv12">12. SINIFLAR</th><th>SINAV YERİ</th>${GV ? '<th>GÖREVLİ<br>ÖĞRETMEN</th>' : ''}</tr></thead><tbody>
      ${G.flatMap(g => g.slot.map((s, i) => `<tr class="${i === 0 ? 'gun-ilk' : ''}">${i === 0 ? `<td class="t" rowspan="${g.slot.length}">${tGos(g.tarih)}</td><td class="t" rowspan="${g.slot.length}">${esc(gunAd(g.tarih).toLocaleUpperCase(tr))}</td>` : ''}<td class="c">${s.no}. SINAV</td><td class="c">${s.ders}. DERS</td>${SV.map(v => `<td class="sv sv${v}">${hucre(s, v)}</td>`).join('')}<td class="c yer">${esc(s.yer)}</td>${GV ? `<td class="gv">${gvHucre(g, s)}</td>` : ''}</tr>`)).join('') || `<tr><td colspan="${GV ? 10 : 9}">Sınav günü yok.</td></tr>`}</tbody></table>
      ${P.bilgi ? `<div class="tf-bilgi"><b>BİLGİ NOTU</b>${esc(P.bilgi).replace(/\n/g, '<br>')}</div>` : ''}      <div class="imza" style="justify-content:flex-end"><div>${esc(P.mudur)}<br>Okul Müdürü</div></div></div>
      <script>(function(){function sig(){var e=document.querySelector('.tf-afis');if(!e)return;e.style.zoom='';var mm=96/25.4,H=210*mm-16*mm-4*mm,ust=e.getBoundingClientRect().top+(window.scrollY||0)-(parseFloat(getComputedStyle(document.body).marginTop)||0),h=e.scrollHeight,k=(H-ust)/h;if(k<1)e.style.zoom=Math.max(.4,k).toFixed(3);}if(document.readyState==='complete')sig();else window.addEventListener('load',sig);window.addEventListener('beforeprint',sig);})();<\/script>`;
    belgeGoster(belgeKabuk(P.baslik, govde, true), P.baslik, true);
  }
  async function tfTik(ev) {
    const b = ev.target.closest('button'); if (!b) return false; const d = b.dataset, P = TF.P;
    if (d.tf === 'kaydet') { if (P.gunler.some(g => !g.tarih)) { uyar('Her sınav günü için tarih seçin.'); return true; } const T = P.gunler.map(g => g.tarih); if (new Set(T).size !== T.length) { uyar('Aynı tarih birden fazla gün olarak eklenmiş.'); return true; }
      if (tfUyari().length && !await onayla('Din kültürü ve seçmeli din dersleri farklı sınıflarda farklı günlere yazılmış. Yine de kaydedilsin mi?')) return true;
      try { await yaz(`telafi:${P.yil}:${P.donem}`, P); TF.anahtar = `telafi:${P.yil}:${P.donem}`; TF.degisti = false; bilgi('Telafi sınavı programı kaydedildi.', 'yesil'); } catch (e) { bilgi('Kaydedilemedi: ' + C.hataYaz(e), 'kirmizi'); } return true; }
    if (d.tf === 'otoata') {   // K-958b: program kaydedilir, Sınav takviminde otomatik atama penceresi açılır
      if (TF.degisti) { try { await yaz(`telafi:${P.yil}:${P.donem}`, P); TF.anahtar = `telafi:${P.yil}:${P.donem}`; TF.degisti = false; } catch (e) { uyar('Program kaydedilemedi: ' + C.hataYaz(e)); return true; } }
      if (window.umalTelafiOtoAta) window.umalTelafiOtoAta(); return true; }
    if (d.tf === 'afis') {   // K-959b: görevliler her açılışta yeniden okunur (Sınav takviminde yeni atananlar da gelsin)
      try { const { data: tg } = await C.sb.from('umal_ayarlar').select('deger').eq('anahtar', 'telafi_gorev').maybeSingle(); TF.gorev = ((tg && tg.deger ? JSON.parse(tg.deger) : null) || {}).oturum || {}; } catch (e) {}
      const P_ = TF.P, n_ = P_.gunler.reduce((t, g) => t + g.slot.filter(s => { const o = (TF.gorev || {})[g.tarih + '|' + parseInt(s.ders, 10)] || {}; return (o.gozcu || []).length || (o.sorumlu || []).length; }).length, 0);
      if (!n_) uyar('Bu programda görevli öğretmen atanmamış; afişte görevli sütunu çıkmaz. Sınav takvimi › Mazeret sınavları › "Görevlileri otomatik ata" ile atayıp kaydedin.');
      tfAfis(); return true; }
    if (d.tf === 'aktar') { await tfAktar(); return true; }
    if (d.tf === 'beden') { const [n, o] = tfBedenHepsi(); TF.degisti = true; tfCiz(); if (n) bilgi(`${o} oturumun sınav yerine, o saatte beden eğitimi dersinde olan ${n} sınıf yazıldı. Kontrol edip kaydedin.`, 'yesil'); else uyar('Telafi oturumlarının hiçbirinde beden eğitimi dersi olan sınıf yok.'); return true; }
    if (d.tf === 'eksik') { const tk = TF.tk = await C.takvimAl(), E = tfEksikler(tk); if (!E.length) { tfCiz(); return true; }   // K-638
      const X = [...new Set(E.map(z => z.x))], gs = Math.max(1, Math.min(8, +TF.gs || 3)); let t = P.gunler.map(g => g.tarih).filter(Boolean).sort().pop() || TF.bas; let gun = null;
      X.forEach(x => { if (!gun || gun.slot.length >= gs) { t = gunEkle(t, 1); while ([0, 6].includes(new Date(t + 'T12:00:00').getDay())) t = gunEkle(t, 1); gun = { tarih: t, slot: [] }; P.gunler.push(gun); }
        const s_ = tfBosSlot(gun.slot.length + 1); const R = tfSeviyeSatir(tk, x); for (const v of SV) { const L = E.filter(z => z.x === x && z.v === v); if (L.length) s_['s' + v] = L.map(({ d, S }) => S.length ? `${d} (${S.join(', ')})` : d).join('\n'); const sn = (x.senaryo || {})[v]; if (sn && L.length) s_['sen' + v] = sn; } gun.slot.push(s_); });
      TF.degisti = true; tfCiz(); bilgi(`${E.length} eksik ders ${X.length} sınav satırı olarak eklendi. Kaydetmeyi unutmayın.`, 'yesil'); return true; }
    if (d.tf === 'gunekle') { const son = P.gunler.map(g => g.tarih).filter(Boolean).sort().pop(); P.gunler.push(tfBosGun(son ? gunEkle(son, new Date(son + 'T12:00:00').getDay() === 5 ? 3 : 1) : TF.bas)); TF.degisti = true; tfCiz(); return true; }
    if (d.tf === 'yilac') { if (TF.degisti && !await onayla('Kaydedilmemiş değişiklikler silinsin mi?')) return true; await telafi(P.yil.trim(), P.donem); bilgi(TF.P.gunler.length ? `${P.yil} ${P.donem} telafi programı açıldı.` : `${P.yil} ${P.donem} için kayıtlı program yok; yeni hazırlayabilirsiniz.`); return true; }
    if (d.tfdonem) { P.donem = d.tfdonem; TF.degisti = true; tfCiz(); return true; }
    if (d.tfdurum) { P.durum = d.tfdurum; TF.degisti = true; tfCiz(); return true; }
    if (d.tfgsil) { if (!await onayla('Bu sınav günü silinsin mi?')) return true; P.gunler.splice(+d.tfgsil, 1); TF.degisti = true; tfCiz(); return true; }
    if (d.tfsek) { const g = P.gunler[+d.tfsek], n = g.slot.length + 1; g.slot.push(tfBosSlot(Math.min(n, 8))); g.slot[g.slot.length - 1].no = n; TF.degisti = true; tfCiz(); return true; }   // K-636
    if (d.tfsgor) { const [g_, s_] = d.tfsgor.split(':').map(Number), G_ = P.gunler[g_], S_ = G_ && G_.slot[s_]; if (!S_) return true;   // K-716cs: görevli seçimi Sınav takviminde açılır (öğrenci listesiyle birlikte)
      if (!G_.tarih) { uyar('Önce bu sınav gününün tarihini seçin.'); return true; }
      if (TF.degisti) { try { await yaz(`telafi:${P.yil}:${P.donem}`, P); TF.anahtar = `telafi:${P.yil}:${P.donem}`; TF.degisti = false; } catch (e) { bilgi('Program kaydedilemedi: ' + C.hataYaz(e), 'kirmizi'); return true; } }
      if (window.umalTelafiGorevAc) window.umalTelafiGorevAc(G_.tarih, S_.ders); return true; }
    if (d.tfssil) { const [g, s_] = d.tfssil.split(':').map(Number); if (!await onayla('Bu sınav satırı silinsin mi?')) return true; P.gunler[g].slot.splice(s_, 1); P.gunler[g].slot.forEach((z, k) => { z.no = k + 1; }); TF.degisti = true; tfCiz(); return true; }
    if (d.tfds) { const [g, s, n] = d.tfds.split(':').map(Number); P.gunler[g].slot[s].ders = n; tfBedenYaz(P.gunler[g].slot[s], P.gunler[g].tarih); TF.degisti = true; tfCiz(); return true; }
    if (d.tfprg) { const [g, s] = d.tfprg.split(':').map(Number); tfPrg(g, s); return true; }
    if (d.tfsec) { const [g, s, v] = d.tfsec.split(':'); tfDersSec(+g, +s, v); return true; }
    return false;
  }
  function tfGirdi(ev) {
    const t = ev.target, d = t.dataset, P = TF.P; if (!P) return;
    if (d.tfm) { P[d.tfm] = t.value; TF.degisti = true; }
    if (d.tfbas) TF.bas = t.value;
    if (d.tfgs) TF.gs = +t.value || 3;
    if (d.tfg) { P.gunler[+d.tfg].tarih = t.value; TF.degisti = true; const sp = t.nextElementSibling; if (sp && t.value) sp.textContent = gunAd(t.value); }
    if (d.tfs) { const [g, s, a] = d.tfs.split(':'); P.gunler[+g].slot[+s][a] = t.value; TF.degisti = true; if (t.tagName === 'TEXTAREA') { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; } }
  }

  // ================================================================ 3) KURUL VE KOMİSYONLAR
  const KR_TEMEL = [['ogretmenler', 'Öğretmenler Kurulu', 'KURUL', '108'], ['sinif', 'Sınıf / Şube Öğretmenler Kurulu', 'KURUL', '108'], ['zumre', 'Zümre Öğretmenler Kurulu', 'KURUL', '108'], ['zumreBas', 'Okul Zümre Başkanları Kurulu', 'KURUL', '108'],
    ['disiplin', 'Okul Öğrenci Ödül ve Disiplin Kurulu', 'KURUL', '108, 185-198'], ['onur', 'Onur Kurulu', 'KURUL', '108, 181-184'], ['sosyal', 'Sosyal Etkinlikler Kurulu', 'KURUL', '108, 115'], ['ihtiyac', 'İhtiyaca Göre Kurul (Bilim / Danışma / Sanat / Proje)', 'KURUL', '108/6'],
    ['sayim', 'Sayım Kurulu', 'KOMISYON', '117'], ['kontenjan', 'Kontenjan Belirleme Komisyonu', 'KOMISYON', '119'], ['rehberlik', 'Rehberlik ve Psikolojik Danışma Hizmetleri Yürütme Komisyonu', 'KOMISYON', '119'], ['onleme', 'Önleme, Müdahale ve Yönlendirme Komisyonu', 'KOMISYON', '119'],
    ['ihale', 'İhale Komisyonu', 'KOMISYON', '119'], ['muayene', 'Muayene ve Kabul Komisyonu', 'KOMISYON', '119'], ['kalite', 'Kalite Kontrol Komisyonu', 'KOMISYON', '119'], ['isg', 'İş Sağlığı ve Güvenliği Ekibi', 'EKIP', '120']];
  const KR = { V: null, yil: '', suz: 'HEPSI', degisti: false };
  async function kurul(yil) {
    KR.yil = yil || KR.yil || egitimYili(); kok.innerHTML = '<div class="soluk">Yükleniyor…</div>';
    try { KR.V = (await oku('kurul:' + KR.yil)) || { ogretmenler: [], kurullar: KR_TEMEL.map(([id, ad, tur, madde]) => ({ id, ad, tur, madde, not: '', uyeler: [] })) }; } catch (e) { kok.innerHTML = bas('Kurul ve Komisyonlar') + `<div class="kart">${kurulumHata(e)}</div>`; return; }
    KR.degisti = false; krCiz();
  }
  const krAd = (V, u) => u.ogr ? ((V.ogretmenler.find(o => o.id === u.ogr) || {}).ad || '(silinmiş)') : u.ad;
  function krCiz() {
    const V = KR.V, L = V.kurullar.filter(k => KR.suz === 'HEPSI' || k.tur === KR.suz);
    kok.innerHTML = bas('Kurul ve Komisyonlar', `${esc(KR.yil)} · ${V.ogretmenler.length} öğretmen · ${V.kurullar.length} kurul / komisyon / ekip`, '<button class="ikincil" data-kr="yazdir">Yazdır / PDF</button><button class="birincil" data-kr="kaydet">Kaydet</button>') +
      `<div class="kart id-not"><b>Yönetmelik dayanağı.</b> Okul kurulları ve zümreler 108. maddede; sosyal etkinlikler kurulu 115; sayım kurulu 117; komisyonlar 119; ekipler 120. maddede düzenlenir. Ödül ve disiplin kurulunun üye şartları 185 ve devamındadır. Bazı oluşumların üye ve işleyişi ilgili yönergeye bırakıldığından otomatik dağıtım taslaktır; seçim gerektiren üyeleri elle girin.</div>
      <div class="kart"><div class="id-satir"><label class="id-et" style="display:flex;gap:6px;align-items:center">Öğretim yılı <input data-kryil="1" value="${esc(KR.yil)}" style="width:110px"></label><button class="ikincil" data-kr="yilac">Aç</button><button class="birincil" data-kr="taslak">Branşlara göre taslak dağıt</button></div></div>
      <div class="id-iki"><div class="kart"><h3 style="margin-top:0">Öğretmen listesi (${V.ogretmenler.length})</h3>
        <div class="dugmeler" style="justify-content:flex-start;margin-top:0"><button class="birincil" data-kr="prg">Ders programından getir</button><button class="ikincil" data-kr="yapistir">Excel'den yapıştır</button></div>
        <div class="id-satir"><input id="krAd" placeholder="Ad Soyad"><input id="krBr" placeholder="Branş"><input id="krGr" placeholder="Görev (ör. Zümre Başkanı)"><button class="ikincil" data-kr="ogekle">Ekle</button></div>
        <div class="id-kaydir" style="max-height:420px"><table class="ds-tablo"><tr><th>Ad Soyad</th><th>Branş</th><th>Görev</th><th>Sınıflar</th><th></th></tr>${V.ogretmenler.map(o => `<tr><td><input data-kro="${o.id}:ad" value="${esc(o.ad)}"></td><td><input data-kro="${o.id}:brans" value="${esc(o.brans)}"></td><td><input data-kro="${o.id}:gorev" value="${esc(o.gorev)}" style="width:120px"></td><td><input data-kro="${o.id}:sinif" value="${esc(o.sinif)}" style="width:120px"></td><td><button class="bag" style="color:var(--kirmizi)" data-krosil="${o.id}">Sil</button></td></tr>`).join('')}</table></div></div>
        <div class="kart"><h3 style="margin-top:0">Kurul / komisyon ekle</h3><div class="id-satir"><input id="krKad" placeholder="Kurul / komisyon adı"><input id="krKm" placeholder="Madde" style="width:80px"></div><div class="cipler" style="margin-top:6px">${['KURUL', 'KOMISYON', 'EKIP'].map(t => `<button class="cip" data-krkekle="${t}">+ ${t === 'KURUL' ? 'Kurul' : t === 'KOMISYON' ? 'Komisyon' : 'Ekip'} olarak ekle</button>`).join('')}</div>
          <button class="ikincil" data-kr="kyapistir" style="margin-top:10px">Hazır listeyi yükle · Excel, Word, PDF</button></div></div>
      <div class="cipler" style="margin:12px 0 8px">${[['HEPSI', 'Tümü'], ['KURUL', 'Kurullar'], ['KOMISYON', 'Komisyonlar'], ['EKIP', 'Ekipler']].map(([k, a]) => `<button class="cip ${KR.suz === k ? 'secili' : ''}" data-krsuz="${k}">${a} (${k === 'HEPSI' ? V.kurullar.length : V.kurullar.filter(x => x.tur === k).length})</button>`).join('')}</div>
      <datalist id="krOgL">${V.ogretmenler.map(o => `<option value="${esc(o.ad)}">`).join('')}</datalist>
      <div class="id-kurullar">${L.map(k => `<div class="kart id-kurul"><div class="id-satir"><input data-krk="${k.id}:ad" value="${esc(k.ad)}" style="flex:1;font-weight:700"><span class="durum-etiketi">${k.tur}</span><span class="soluk kucuk">Md. ${esc(k.madde)}</span><button class="bag" style="color:var(--kirmizi)" data-krksil="${k.id}">Sil</button></div>
        ${k.not ? `<div class="soluk kucuk">${esc(k.not)}</div>` : ''}<div class="id-uyeler">${k.uyeler.map((u, i) => `<span class="id-uye"><b>${esc(krAd(V, u))}</b><input data-kru="${k.id}:${i}" value="${esc(u.gorev)}" title="Görevi"><button data-krusil="${k.id}:${i}" title="Çıkar">✕</button></span>`).join('') || '<span class="soluk kucuk">Üye yok.</span>'}</div>
        <div class="id-satir"><input list="krOgL" data-kruekle="${k.id}" placeholder="Üye ekle: öğretmen adı yazın ya da seçin, Enter"></div></div>`).join('')}</div>
      <div id="idBilgi" class="id-bilgi"></div>`;
  }
  function krTaslak() {
    const V = KR.V; if (!V.ogretmenler.length) { uyar('Önce öğretmen listesini yükleyin.'); return; }
    const br = [...new Set(V.ogretmenler.map(o => o.brans.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, tr));
    const zb = o => norm(o.gorev).includes('zumre baskani');
    const zumreler = br.map(b => ({ id: 'z-' + norm(b).replace(/ /g, '-'), ad: `${b} Zümre Öğretmenler Kurulu`, tur: 'KURUL', madde: '108', not: 'Aynı branştaki öğretmenler taslak gruplandı; başkanı ve üyeleri kontrol edin.', uyeler: V.ogretmenler.filter(o => norm(o.brans) === norm(b)).map(o => ({ ogr: o.id, gorev: zb(o) ? 'Zümre Başkanı' : 'Üye' })) }));
    const sn = [...new Set(V.ogretmenler.flatMap(o => String(o.sinif || '').split(/[,;]/).map(s => s.trim()).filter(Boolean)))].sort(sinifSira);
    const siniflarK = sn.map(s => ({ id: 's-' + norm(s).replace(/ /g, '-'), ad: `${s} Sınıf / Şube Öğretmenler Kurulu`, tur: 'KURUL', madde: '108', not: 'Bu sınıfa derse giren öğretmenler taslak eklendi.', uyeler: V.ogretmenler.filter(o => String(o.sinif || '').split(/[,;]/).map(x => x.trim()).includes(s)).map(o => ({ ogr: o.id, gorev: 'Öğretmen' })) }));
    V.kurullar = V.kurullar.filter(k => !/^(z|s)-/.test(k.id) && !['zumre', 'sinif'].includes(k.id)).map(k => k.id === 'ogretmenler' ? { ...k, uyeler: [{ ad: MUDUR, gorev: 'Başkan (Okul Müdürü)' }, ...V.ogretmenler.map(o => ({ ogr: o.id, gorev: 'Öğretmen' }))] }
      : k.id === 'zumreBas' ? { ...k, uyeler: br.map(b => V.ogretmenler.find(o => norm(o.brans) === norm(b) && zb(o))).filter(Boolean).map(o => ({ ogr: o.id, gorev: 'Zümre Başkanı' })), not: 'Yalnız görevi "Zümre Başkanı" yazılı öğretmenler eklendi; eksikleri elle tamamlayın.' } : k);
    V.kurullar = [...V.kurullar, ...siniflarK, ...zumreler]; KR.degisti = true; krCiz();
    bilgi(`${V.ogretmenler.length} öğretmen Öğretmenler Kuruluna; ${siniflarK.length} sınıf/şube kurulu ve ${zumreler.length} zümre taslak hazırlandı. Seçim gerektiren üyeleri elle girip kaydedin.`);
  }
  function krYazdir() {
    const V = KR.V, gr = t => V.kurullar.filter(k => k.tur === t);
    const tablo = k => `<h2>${esc(k.ad)} <span class="k">(Md. ${esc(k.madde)})</span></h2><table><tr><th style="width:8mm">#</th><th>Adı Soyadı</th><th>Görevi</th><th style="width:30mm">İmza</th></tr>${k.uyeler.map((u, i) => `<tr><td>${i + 1}</td><td>${esc(krAd(V, u))}</td><td>${esc(u.gorev)}</td><td></td></tr>`).join('') || '<tr><td colspan="4">Üye girilmedi.</td></tr>'}</table>`;
    const govde = `<p style="text-align:center"><b>${esc(KR.yil)} EĞİTİM ÖĞRETİM YILI KURUL, KOMİSYON VE EKİPLER</b></p>${[['KURUL', 'KURULLAR'], ['KOMISYON', 'KOMİSYONLAR'], ['EKIP', 'EKİPLER']].map(([t, a]) => gr(t).length ? `<h2 style="text-align:center;border-bottom:1px solid #000">${a}</h2>${gr(t).map(tablo).join('')}` : '').join('')}<div class="imza" style="justify-content:flex-end"><div>${esc(MUDUR)}<br>Okul Müdürü</div></div>`;
    belgeGoster(belgeKabuk('Kurul ve Komisyonlar', govde), 'Kurul ve Komisyonlar');
  }
  async function krTik(ev) {
    const b = ev.target.closest('button'); if (!b) return false; const d = b.dataset, V = KR.V;
    if (d.kr === 'kaydet') { const A = V.ogretmenler.map(o => norm(o.ad)); if (new Set(A).size !== A.length) { uyar('Öğretmen listesinde aynı ad birden fazla var.'); return true; } try { await yaz('kurul:' + KR.yil, V); KR.degisti = false; bilgi(`${KR.yil} kaydedildi.`, 'yesil'); } catch (e) { bilgi('Kaydedilemedi: ' + C.hataYaz(e), 'kirmizi'); } return true; }
    if (d.kr === 'yilac') { if (KR.degisti && !await onayla('Kaydedilmemiş değişiklikler silinsin mi?')) return true; await kurul(kok.querySelector('[data-kryil]').value.trim()); return true; }
    if (d.kr === 'taslak') { if (!await onayla('Öğretmen listesinden güvenle çıkarılabilen taslaklar oluşturulur: Öğretmenler Kurulu, sınıf bilgisi olan sınıf/şube kurulları ve branş zümreleri. Seçim ya da başka mevzuat gerektiren komisyonlara üye atanmaz; elle yaptığınız diğer atamalar korunur. Devam edilsin mi?')) return true; krTaslak(); return true; }
    if (d.kr === 'yazdir') { krYazdir(); return true; }
    if (d.kr === 'prg') { const L = ogretmenler(); let n = 0; L.forEach(o => { const v = V.ogretmenler.find(x => norm(x.ad) === norm(o.ad)); if (v) { if (!v.sinif) v.sinif = o.siniflar.join(', '); if (!v.brans) v.brans = o.brans; } else { V.ogretmenler.push({ id: 'g' + uid(), ad: o.ad, brans: o.brans, gorev: 'Öğretmen', sinif: o.siniflar.join(', ') }); n++; } }); V.ogretmenler.sort((a, b) => a.ad.localeCompare(b.ad, tr)); KR.degisti = true; krCiz(); bilgi(`${n} öğretmen ders programından eklendi (branş: en çok girdiği ders; sınıflar: derse girdiği şubeler). Kontrol edin.`); return true; }
    if (d.kr === 'yapistir') { yapistirPenceresi('Öğretmen listesi', 'Sütunlar: <b>Ad Soyad, Branş, Görev, Sınıf</b>. Birden fazla sınıfı virgülle yazın. Zümre başkanı için Görev sütununa "Zümre Başkanı" yazın.', async R => {
        const h = baslikBul(R, ['ad soyad', 'adi soyadi', 'ogretmen']) >= 0 || baslikBul(R, ['brans', 'alan']) >= 0, H = (R[0] || []).map(norm), ix = (L_, v) => { const i = H.findIndex(x => L_.includes(x)); return i >= 0 ? i : v; };
        const iA = h ? ix(['ad soyad', 'adi soyadi', 'ogretmen'], 0) : 0, iB = h ? ix(['brans', 'alan', 'ders'], 1) : 1, iG = h ? ix(['gorev', 'unvan'], 2) : 2, iS = h ? ix(['sinif', 'sube', 'siniflar'], 3) : 3;
        const Y = (h ? R.slice(1) : R).filter(r => (r[iA] || '').trim()).map(r => ({ id: 'g' + uid(), ad: r[iA].trim(), brans: (r[iB] || '').trim(), gorev: (r[iG] || '').trim() || 'Öğretmen', sinif: (r[iS] || '').trim() }));
        if (!Y.length) { uyar('Öğretmen adı bulunamadı.'); return; } if (V.ogretmenler.length && !await onayla(`${Y.length} öğretmen bulundu. Mevcut liste bununla değiştirilsin mi?`)) return;
        V.ogretmenler = Y; KR.degisti = true; krCiz(); bilgi(`${Y.length} öğretmen alındı. Kaydetmeyi unutmayın.`); }); return true; }
    if (d.kr === 'kyapistir') { yapistirPenceresi('Kurul / komisyon listesi', 'Okulun hazır listesini <b>Excel, Word ya da PDF</b> olarak seçin ya da yapıştırın. Kurul / komisyon / ekip adı geçen satır yeni bir başlık sayılır, altındaki satırlar üyesi olur (<b>Ad Soyad, Görevi</b>). Tek tabloda <b>Kurul adı, Üye, Görevi</b> sütunları da olur. Aynı adlı kurul varsa üyeleri ona eklenir.', R => {   // K-737
        const grupRe = /(kurul|komisyon|ekib|ekip|zümre|zumre)/i, unvanRe = /^(t\.?\s*c\.?|ümraniye|umraniye|.*müdürlüğü|.*eğitim öğretim yılı|sıra|s\.?\s*no|#|adı? soyadı?|görevi?|imza|branşı?)$/i;
        const turBul = a => { const t = norm(a); return /ekip|ekib/.test(t) ? 'EKIP' : /kurul|zumre/.test(t) ? 'KURUL' : 'KOMISYON'; };
        const kurulBul = a => { const n = norm(a); let k = V.kurullar.find(x => norm(x.ad) === n); if (!k) { k = { id: 'k' + uid(), ad: a.trim(), tur: turBul(a), madde: '', not: '', uyeler: [] }; V.kurullar.push(k); yeniK++; } return k; };
        const uyeEkle = (k, ad, gorev) => { ad = ad.replace(/\s+/g, ' ').trim(); if (!ad || ad.length < 4 || !/[a-zçğıöşü]/i.test(ad) || grupRe.test(ad) || unvanRe.test(ad)) return; const o = V.ogretmenler.find(x => norm(x.ad) === norm(ad));
          if (k.uyeler.some(u => norm(krAd(V, u)) === norm(ad))) return; k.uyeler.push(o ? { ogr: o.id, gorev: gorev || 'Üye' } : { ad: C.baslik ? C.baslik(ad) : ad, gorev: gorev || 'Üye' }); uyeN++; if (!o) tanimsiz.add(ad); };
        let yeniK = 0, uyeN = 0, cur = null; const tanimsiz = new Set();
        const H = (R[0] || []).map(norm), iK = H.findIndex(x => /kurul|komisyon|ekip/.test(x) && !/gorev/.test(x)), iU = H.findIndex(x => /ad soyad|adi soyadi|uye|ogretmen/.test(x)), iG = H.findIndex(x => /gorev|unvan/.test(x));
        if (iK >= 0 && iU >= 0) R.slice(1).forEach(r => { const ka = (r[iK] || '').trim(); if (ka) cur = kurulBul(ka); if (cur) uyeEkle(cur, r[iU] || '', iG >= 0 ? (r[iG] || '').trim() : ''); });
        else R.forEach(r => { const c = r.map(z => String(z || '').trim()).filter(Boolean); if (!c.length) return; const gi = c.findIndex(z => grupRe.test(z) && z.length < 120 && !/^(üye|başkan|sekreter)/i.test(z) && !/ogretim yili|(kurul|komisyon|ekip)(lar|ler)/.test(norm(z)));
          if (gi >= 0 && c.filter(z => !/^\d+[.)]?$/.test(z)).length <= 2) { cur = kurulBul(c[gi].replace(/^\d+[.)-]\s*/, '').replace(/[:：]\s*$/, '')); return; }
          if (!cur) return; const C_ = c.filter(z => !/^\d+[.)]?$/.test(z) && !/^\d{10,}$/.test(z)); if (!C_.length) return; uyeEkle(cur, C_[0].replace(/^\d+[.)-]\s*/, ''), (C_[1] || '').replace(/^[-–:]\s*/, '')); });
        if (!yeniK && !uyeN) { uyar('Listede kurul / komisyon adı bulunamadı. Başlık satırlarında "Kurulu", "Komisyonu" ya da "Ekibi" geçmeli.'); return; }
        KR.degisti = true; krCiz(); bilgi(`${yeniK} yeni kurul/komisyon, ${uyeN} üye eklendi.${tanimsiz.size ? ` Öğretmen listesinde olmayan ${tanimsiz.size} ad yazıldığı gibi eklendi: ${[...tanimsiz].slice(0, 12).join(', ')}${tanimsiz.size > 12 ? '…' : ''}.` : ''} Kontrol edip kaydedin.`); }); return true; }
    if (d.kr === 'ogekle') { const a = kok.querySelector('#krAd').value.trim(); if (!a) { uyar('Öğretmen adını yazın.'); return true; } V.ogretmenler.push({ id: 'g' + uid(), ad: a, brans: kok.querySelector('#krBr').value.trim(), gorev: kok.querySelector('#krGr').value.trim() || 'Öğretmen', sinif: '' }); KR.degisti = true; krCiz(); return true; }
    if (d.krosil) { V.ogretmenler = V.ogretmenler.filter(o => o.id !== d.krosil); V.kurullar.forEach(k => { k.uyeler = k.uyeler.filter(u => u.ogr !== d.krosil); }); KR.degisti = true; krCiz(); return true; }
    if (d.krkekle) { const a = kok.querySelector('#krKad').value.trim(); if (!a) { uyar('Kurul / komisyon adını yazın.'); return true; } V.kurullar.push({ id: 'k' + uid(), ad: a, tur: d.krkekle, madde: kok.querySelector('#krKm').value.trim(), not: '', uyeler: [] }); KR.degisti = true; krCiz(); return true; }
    if (d.krksil) { const k = V.kurullar.find(x => x.id === d.krksil); if (!await onayla(`"${k.ad}" silinsin mi?`)) return true; V.kurullar = V.kurullar.filter(x => x !== k); KR.degisti = true; krCiz(); return true; }
    if (d.krsuz) { KR.suz = d.krsuz; krCiz(); return true; }
    if (d.krusil) { const [k, i] = d.krusil.split(':'); V.kurullar.find(x => x.id === k).uyeler.splice(+i, 1); KR.degisti = true; krCiz(); return true; }
    return false;
  }
  function krGirdi(ev) {
    const t = ev.target, d = t.dataset, V = KR.V; if (!V) return;
    if (d.kro) { const [i, a] = d.kro.split(':'); V.ogretmenler.find(o => o.id === i)[a] = t.value; KR.degisti = true; }
    if (d.krk) { const [i, a] = d.krk.split(':'); V.kurullar.find(k => k.id === i)[a] = t.value; KR.degisti = true; }
    if (d.kru) { const [k, i] = d.kru.split(':'); V.kurullar.find(x => x.id === k).uyeler[+i].gorev = t.value; KR.degisti = true; }
  }
  function krEnter(ev) {
    const t = ev.target; if (ev.key !== 'Enter' || !t.dataset.kruekle) return; ev.preventDefault();
    const V = KR.V, k = V.kurullar.find(x => x.id === t.dataset.kruekle), a = t.value.trim(); if (!a) return;
    const o = V.ogretmenler.find(x => norm(x.ad) === norm(a));
    if (o ? k.uyeler.some(u => u.ogr === o.id) : k.uyeler.some(u => norm(u.ad) === norm(a))) { uyar('Bu kişi zaten üye.'); return; }
    k.uyeler.push(o ? { ogr: o.id, gorev: 'Üye' } : { ad: a, gorev: 'Üye' }); KR.degisti = true; krCiz();
    const y = kok.querySelector(`[data-kruekle="${CSS.escape(k.id)}"]`); if (y) y.focus();
  }

  // ================================================================ 4) SINIF OLUŞTURMA
  const SO = { V: null, yil: '', sv: '9', birlikte: true, degisti: false };
  const soSubeler = () => Array.from({ length: SO.V.sube }, (_, i) => `${SO.sv}-${String.fromCharCode(65 + i)}`);
  async function sinifOlustur(yil, sv) {
    SO.yil = yil || SO.yil || egitimYili(); SO.sv = sv || SO.sv; kok.innerHTML = '<div class="soluk">Yükleniyor…</div>';
    try { SO.V = (await oku(`sinif:${SO.yil}:${SO.sv}`)) || { sube: Math.max(1, siniflar().filter(s => seviye(s) === SO.sv).length || 4), ogr: [] }; } catch (e) { kok.innerHTML = bas('Sınıf Oluşturma') + `<div class="kart">${kurulumHata(e)}</div>`; return; }
    SO.degisti = false; soCiz();
  }
  function soCiz() {
    const V = SO.V, S_ = soSubeler(), say = S_.map(s => { const L = V.ogr.filter(o => o.sube === s); return { s, n: L.length, k: L.filter(o => o.cins === 'K').length, e: L.filter(o => o.cins === 'E').length, b: L.filter(o => !o.cins).length }; });
    const atanmamis = V.ogr.filter(o => !o.sube).length;
    kok.innerHTML = bas('Sınıf Oluşturma', `${esc(SO.yil)} · ${SO.sv}. sınıflar · ${V.ogr.length} öğrenci`, '<button class="ikincil" data-so="excel">Excel olarak indir</button><button class="ikincil" data-so="yazdir">Sınıf listelerini yazdır</button><button class="birincil" data-so="kaydet">Kaydet</button>') +
      `<div class="cipler" style="margin:6px 0 10px">${SV.map(v => `<button class="cip ${SO.sv === v ? 'secili' : ''}" style="border-color:${SVR[v]}" data-sosv="${v}">${v}. sınıflar</button>`).join('')}<label class="id-et" style="display:inline-flex;gap:6px;align-items:center;margin-left:10px">Öğretim yılı <input data-soyil="1" value="${esc(SO.yil)}" style="width:110px"></label><button class="ikincil" data-so="yilac">Aç</button></div>
      <div class="kart"><div class="id-satir"><span class="id-et">Şube sayısı</span><button class="cip mini" data-so="eksi">−</button><b style="min-width:24px;text-align:center">${V.sube}</b><button class="cip mini" data-so="arti">+</button>
        <button class="id-tik ${SO.birlikte ? 'secili' : ''}" data-so="birlikte"><i></i><span>Önceki sınıf arkadaşlarını mümkün olduğunca birlikte tut</span></button><button class="birincil" data-so="dagit" style="margin-left:auto">Dengeli dağılım oluştur</button></div>
        <div class="dugmeler" style="justify-content:flex-start"><button class="ikincil" data-so="yapistir">Excel'den öğrenci listesi yapıştır</button>${SO.sv !== '9' ? `<button class="ikincil" data-so="mevcut">Şu anki ${+SO.sv - 1}. sınıflardan getir</button>` : ''}<button class="ikincil" data-so="tekekle">+ Tek öğrenci ekle</button>${V.ogr.length ? '<button class="bag" style="color:var(--kirmizi);margin-left:auto" data-so="temizle">Listeyi temizle</button>' : ''}</div>
        <div class="soluk kucuk">Sütunlar: <b>Ad Soyad, Cinsiyet (Kız/Erkek), Önceki Sınıf, Okul No</b>. Kız/erkek bilgisi olmayan öğrenci yalnız sayı dengesine katılır. Fotoğraftan listeyi bana gönderirseniz tabloya ben de çevirebilirim.</div></div>
      <div class="id-sube">${say.map(x => `<div class="kart" style="--sv:${SVR[SO.sv]}"><b>${esc(x.s)}</b><span>${x.n} öğrenci</span><small>Kız ${x.k} · Erkek ${x.e}${x.b ? ` · belirtilmemiş ${x.b}` : ''}</small></div>`).join('')}${atanmamis ? `<div class="kart uyari"><b>Atanmamış</b><span>${atanmamis} öğrenci</span><small>dağıtın ya da elle seçin</small></div>` : ''}</div>
      <div class="kart"><div class="id-kaydir" style="max-height:560px"><table class="ds-tablo"><tr><th>Şube</th><th>Okul No</th><th>Ad Soyad</th><th>Cinsiyet</th><th>Önceki sınıf</th><th></th></tr>
        ${V.ogr.slice().sort((a, b) => sinifSira(a.sube || 'zz', b.sube || 'zz') || a.ad.localeCompare(b.ad, tr)).map(o => `<tr><td><div class="cipler">${S_.map(s => `<button class="cip mini ${o.sube === s ? 'secili' : ''}" data-sosube="${o.id}:${s}">${s.split('-')[1]}</button>`).join('')}</div></td><td><input data-sog="${o.id}:no" value="${esc(o.no)}" style="width:70px"></td><td><input data-sog="${o.id}:ad" value="${esc(o.ad)}"></td>
          <td><div class="cipler">${[['K', 'Kız'], ['E', 'Erkek']].map(([k, a]) => `<button class="cip mini ${o.cins === k ? 'secili' : ''}" data-socins="${o.id}:${k}">${a}</button>`).join('')}</div></td><td><input data-sog="${o.id}:onceki" value="${esc(o.onceki)}" style="width:70px"></td><td><button class="bag" style="color:var(--kirmizi)" data-sosil="${o.id}">Sil</button></td></tr>`).join('') || '<tr><td colspan="6" class="soluk">Bu sınıf düzeyi için öğrenci yok.</td></tr>'}</table></div></div>
      <div id="idBilgi" class="id-bilgi"></div>`;
  }
  function soDagit() {
    const V = SO.V, N = soSubeler(), L = V.ogr; if (!L.length) { uyar('Önce öğrenci listesi yükleyin.'); return; }
    const hk = L.filter(o => o.cins === 'K').length / N.length, he = L.filter(o => o.cins === 'E').length / N.length, hb = L.length / N.length, A = N.map(() => []);
    const G = new Map(); L.forEach(o => { const k = SO.birlikte && o.onceki ? 'o:' + norm(o.onceki) : 'i:' + o.id; G.set(k, [...(G.get(k) || []), o]); });
    for (const grup of [...G.values()].sort((a, b) => b.length - a.length)) for (const o of grup) {
      const s = A.map((l, i) => { if (l.length >= Math.ceil(hb) && A.some(c => c.length < Math.ceil(hb))) return { i, p: 1e9 };
        const k = l.filter(x => x.cins === 'K').length + (o.cins === 'K'), e = l.filter(x => x.cins === 'E').length + (o.cins === 'E');
        const c = (hk ? Math.abs(k - hk) / Math.max(hk, 1) : 0) + (he ? Math.abs(e - he) / Math.max(he, 1) : 0), b = Math.abs(l.length + 1 - hb) / Math.max(hb, 1), ark = o.onceki ? l.filter(x => norm(x.onceki) === norm(o.onceki)).length : 0;
        return { i, p: c * 3 + b * 1.8 - (SO.birlikte && ark ? Math.min(ark, 4) * .12 : 0) + l.length * 1e-4 }; }).sort((a, b) => a.p - b.p || a.i - b.i)[0].i;
      A[s].push(o); o.sube = N[s];
    }
    SO.degisti = true; soCiz(); bilgi(`${L.length} öğrenci ${N.length} şubeye dağıtıldı. Kız/erkek ve önceki sınıf dengesini kontrol edip gerekirse elle değiştirin.`);
  }
  function soYazdir() {
    const V = SO.V, N = soSubeler();
    const govde = N.map(s => { const L = V.ogr.filter(o => o.sube === s).sort((a, b) => a.ad.localeCompare(b.ad, tr)); return `<div class="sayfa"><p style="text-align:center"><b>${esc(SO.yil)} EĞİTİM ÖĞRETİM YILI ${esc(s)} SINIF LİSTESİ</b></p><p>Toplam ${L.length} öğrenci · Kız ${L.filter(o => o.cins === 'K').length} · Erkek ${L.filter(o => o.cins === 'E').length}</p><table><tr><th style="width:8mm">#</th><th style="width:22mm">Okul No</th><th>Adı Soyadı</th><th style="width:20mm">Cinsiyet</th><th style="width:26mm">Önceki Sınıf</th></tr>${L.map((o, i) => `<tr><td>${i + 1}</td><td>${esc(o.no)}</td><td>${esc(o.ad)}</td><td>${o.cins === 'K' ? 'Kız' : o.cins === 'E' ? 'Erkek' : ''}</td><td>${esc(o.onceki)}</td></tr>`).join('')}</table><div class="imza" style="justify-content:flex-end"><div>${esc(MUDUR)}<br>Okul Müdürü</div></div></div>`; }).join('');
    belgeGoster(belgeKabuk('Sınıf Listeleri', govde), `${SO.sv}. sınıf listeleri`);
  }
  async function soTik(ev) {
    const b = ev.target.closest('button'); if (!b) return false; const d = b.dataset, V = SO.V, k = d.so;
    if (k === 'kaydet') { try { await yaz(`sinif:${SO.yil}:${SO.sv}`, V); SO.degisti = false; bilgi(`${SO.yil} · ${SO.sv}. sınıf kaydedildi (${V.ogr.length} öğrenci).`, 'yesil'); } catch (e) { bilgi('Kaydedilemedi: ' + C.hataYaz(e), 'kirmizi'); } return true; }
    if (d.sosv || k === 'yilac') { if (SO.degisti && !await onayla('Kaydedilmemiş değişiklikler silinsin mi?')) return true; await sinifOlustur(k === 'yilac' ? kok.querySelector('[data-soyil]').value.trim() : SO.yil, d.sosv || SO.sv); return true; }
    if (k === 'eksi' || k === 'arti') { V.sube = Math.max(1, Math.min(20, V.sube + (k === 'arti' ? 1 : -1))); const N = soSubeler(); V.ogr.forEach(o => { if (o.sube && !N.includes(o.sube)) o.sube = ''; }); SO.degisti = true; soCiz(); return true; }
    if (k === 'birlikte') { SO.birlikte = !SO.birlikte; soCiz(); return true; }
    if (k === 'dagit') { if (V.ogr.some(o => o.sube) && !await onayla('Var olan şube atamaları yeniden yapılacak. Devam edilsin mi?')) return true; soDagit(); return true; }
    if (k === 'excel') { indir(`${SO.sv}. sınıf dağılımı ${SO.yil}`, [['Şube', 'Okul No', 'Ad Soyad', 'Cinsiyet', 'Önceki Sınıf'], ...V.ogr.slice().sort((a, b) => sinifSira(a.sube || 'zz', b.sube || 'zz') || a.ad.localeCompare(b.ad, tr)).map(o => [o.sube, o.no, o.ad, o.cins === 'K' ? 'Kız' : o.cins === 'E' ? 'Erkek' : '', o.onceki])]); return true; }
    if (k === 'yazdir') { soYazdir(); return true; }
    if (k === 'temizle') { if (!await onayla(`${SO.sv}. sınıf listesindeki ${V.ogr.length} öğrenci silinsin mi?`)) return true; V.ogr = []; SO.degisti = true; soCiz(); return true; }
    if (k === 'mevcut') { const L = OGR.filter(o => seviye(o.sinif) === String(+SO.sv - 1)); if (!L.length) { uyar('Şu anki listede bu seviyede öğrenci yok.'); return true; } if (V.ogr.length && !await onayla(`${L.length} öğrenci bulundu. Mevcut liste bununla değiştirilsin mi?`)) return true;
      V.ogr = L.map(o => ({ id: 'o' + uid(), ad: C.baslik(o.ad), no: String(o.no), cins: '', onceki: o.sinif, sube: '' })); SO.degisti = true; soCiz(); bilgi(`${L.length} öğrenci önceki sınıflarıyla alındı. Kız/erkek bilgisi panelde olmadığından boş; dağıtım şimdilik sayı ve önceki sınıf dengesine göre yapılır.`); return true; }
    if (k === 'yapistir') { yapistirPenceresi(`${SO.sv}. sınıf öğrenci listesi`, 'Sütunlar: <b>Ad Soyad, Cinsiyet, Önceki Sınıf, Okul No</b> (başlık satırı olabilir).', async R => {
        const H = (R[0] || []).map(norm), h = H.some(x => ['ad soyad', 'adi soyadi', 'cinsiyet'].includes(x)), ix = (L_, v) => { const i = H.findIndex(x => L_.includes(x)); return h && i >= 0 ? i : v; };
        const iA = ix(['ad soyad', 'adi soyadi', 'ogrenci'], 0), iC = ix(['cinsiyet', 'cins'], 1), iO = ix(['onceki sinif', 'sinif', 'sube'], 2), iN = ix(['okul no', 'no', 'numara'], 3);
        const Y = (h ? R.slice(1) : R).filter(r => (r[iA] || '').trim()).map(r => { const c = norm(r[iC]); return { id: 'o' + uid(), ad: r[iA].trim(), cins: /^k|kiz|kadin/.test(c) ? 'K' : /^e|erkek/.test(c) ? 'E' : '', onceki: (r[iO] || '').trim(), no: (r[iN] || '').trim(), sube: '' }; });
        if (!Y.length) { uyar('Öğrenci adı bulunamadı.'); return; } if (V.ogr.length && !await onayla(`${Y.length} öğrenci bulundu. Mevcut liste bununla değiştirilsin mi?`)) return;
        V.ogr = Y; SO.degisti = true; soCiz(); bilgi(`${Y.length} öğrenci alındı; "Dengeli dağılım oluştur"a basın.`); }); return true; }
    if (k === 'tekekle') { const a = await girdiAl('Öğrencinin adı soyadı:', ''); if (!a || !a.trim()) return true; V.ogr.push({ id: 'o' + uid(), ad: a.trim(), no: '', cins: '', onceki: '', sube: '' }); SO.degisti = true; soCiz(); return true; }
    if (d.sosube) { const [i, s] = d.sosube.split(':'), o = V.ogr.find(x => x.id === i); o.sube = o.sube === s ? '' : s; SO.degisti = true; soCiz(); return true; }
    if (d.socins) { const [i, c] = d.socins.split(':'), o = V.ogr.find(x => x.id === i); o.cins = o.cins === c ? '' : c; SO.degisti = true; soCiz(); return true; }
    if (d.sosil) { V.ogr = V.ogr.filter(o => o.id !== d.sosil); SO.degisti = true; soCiz(); return true; }
    return false;
  }
  function soGirdi(ev) { const t = ev.target, d = t.dataset; if (d.sog && SO.V) { const [i, a] = d.sog.split(':'); SO.V.ogr.find(o => o.id === i)[a] = t.value; SO.degisti = true; } }

  // ================================================================ 5) VELİ TOPLANTISI
  const VT_ADIM = ['Toplantı planı', 'Öğretmen duyurusu', 'Veli daveti', 'Katılım çizelgesi', 'Toplantı tutanağı', 'Veli görüşmesi ve takip', 'Sınıf dosyası'];
  const VT_GUNDEM = 'Sınıf öğretmeninin açılış konuşması ve veliler arasından yazman seçimi\nOkul kuralları, okulun işleyişi ve güvenlik tedbirleri ile ilgili bilgilendirme\nSınıfın davranış, disiplin ve devamsızlık durumunun görüşülmesi\nÖdevler, performans ve proje ödevleri hakkında bilgilendirme\nOkul Aile Birliği: okulun fiziki ortamlarının düzeni, maddi durumu, veli desteğinin sağlanması\nÖğrencilerin akademik durumlarının görüşülmesi\nDilek ve temenniler';
  const VT = { L: [], M: null, adim: 0, ara: '', degisti: false };
  // K-735: sınıf dosyası (sınıf öğretmenine verilen evrak) — kapak/içindekiler, tutanak, veli imza, fotoğraflı liste, devamsızlık, sınıf kuralları, öğretmen imza sirküsü
  const VT_KURAL = 'Derse zamanında gelir, ders başlamadan önce hazırlığımızı tamamlarız.\nDers araç ve gereçlerimizi eksiksiz getiririz.\nÖğretmenlerimizi ve arkadaşlarımızı dikkate dinler, söz almak için el kaldırırız.\nKonuşan kişinin sözünü kesmeyiz, uygun bir üslupla iletişim kurarız.\nDers sırasında izinsiz yerimizden kalkmayız ve ders düzenini bozacak davranışlardan kaçınırız.\nSınıfımızı, okulun tüm alanlarını temiz ve düzenli tutarız.\nOkul eşyalarını ve arkadaşlarımızın eşyalarını özenle kullanır, zarar vermeyiz.\nArkadaşlarımıza karşı saygılı davranır; hakaret, alay, zorbalık ve ayrımcı davranışlardan uzak dururuz.\nFarklı düşüncelere, inançlara ve kişisel alanlara saygı gösteririz.\nOkulun ve sınıfın ortak kurallarına uyar, okulumuzun düzenini ve itibarını koruruz.\nSınav ve değerlendirmelerde dürüst davranır, kopya çekmez ve kopya çekilmesine yardımcı olmayız.\nOkulumuzun belirlediği kılık-kıyafet kurallarına uyarız.\nCep telefonu, tablet, akıllı saat ve diğer bilişim araçlarını öğretmenin bilgisi ve izni olmadan ders sırasında kullanmayız.\nBilişim araçlarını eğitim-öğretimin amacına ve okulun belirlediği kurallara uygun kullanırız.\nDersin akışını bozacak şekilde bilişim araçlarıyla ilgilenmeyiz.\nİzinsiz fotoğraf, video veya ses kaydı yapmayız ve bu içerikleri paylaşmayız.\nOkul binası, eklentileri ve okulun bulunduğu alanlarda tütün, tütün mamulü veya tütün mamulünü taklit eden ürünleri kullanmayız ve bulundurmayız.\nSorunlarımızı kavga, tehdit veya şiddet yoluyla değil, konuşarak ve saygılı bir şekilde çözeriz.\nÖğretmenlerimize, okul yöneticilerimize ve okul çalışanlarımıza karşı her zaman saygılı ve nazik davranırız.\nKendimizi akademik, sosyal ve kişisel yönden geliştirmek için sorumluluk alır, okulun sunduğu fırsatları en iyi şekilde değerlendiririz.';
  const VT_DISIPLIN = [['Kopya çekmek veya kopya çekilmesine yardımcı olmak', 'Kınama cezası', 'Madde 164/1-ı'], ['Toplu kopya çekmek veya çekilmesine yardımcı olmak', '1–5 gün kısa süreli uzaklaştırma cezası', 'Madde 164/2-j'], ['Tütün, tütün mamulü veya tütün mamulünü taklit eden ürünleri bulundurmak veya kullanmak', 'Kınama cezası', 'Madde 164/1-ç'], ['Kılık-kıyafete ilişkin mevzuat hükümlerine uymamak', 'Kınama cezası', 'Madde 164/1-c'], ['Bilişim araçlarını öğretmenler kurulunca belirlenen usul ve esaslara aykırı kullanmak', 'Kınama cezası', 'Madde 164/1-l'], ['Ders saatinde öğretmenin bilgisi ve kontrolü dışında bilişim araçlarını açık tutarak dersin akışını bozmak', 'Kınama cezası', 'Madde 164/1-n'], ['Dersler arası ve öğle arası dinlenme sürelerinde okul yönetiminin izni dışında bilişim araçlarını yanında bulundurmak veya kullanmak', 'Kınama cezası', 'Madde 164/1-o']];
  const vtDersler = s => {   // sınıfın haftalık programı: { izgara: {gun-n: {ders, ogretmen}}, liste: [[ders, öğretmenler]] }
    const S = ((PRG || {}).siniflar || {})[s] || {}, L = new Map();
    Object.values(S).forEach(h => { if (!h || !h.ders) return; const og = (h.ogretmen || []).map(o => String(o).replace(/\s+\d+$/, '').trim()).filter(Boolean); const k = h.ders.trim(); if (!L.has(k)) L.set(k, new Set()); og.forEach(o => L.get(k).add(o)); });
    return { S, liste: [...L].map(([d, O]) => [d, [...O]]).sort((a, b) => a[0].localeCompare(b[0], tr)) };
  };
  const vtSO = (M, s) => { if ((M.so || {})[s]) return M.so[s]; const r = vtDersler(s).liste.find(([d]) => /rehberlik/i.test(d)); return r && r[1][0] ? r[1][0] : ''; };   // sınıf öğretmeni: elle yazılan ya da Rehberlik dersine giren
  const vtBos = () => ({ id: 'v' + uid(), yil: egitimYili(), baslik: 'Veli Toplantısı', donem: '1. dönem', sinif: '', tarih: bugun(), saat: '', yer: '', baskan: MUDUR, sayi: '', gundem: VT_GUNDEM, konular: '', kararlar: '', katilim: {}, takip: [], gorusme: { no: '', konu: '', ozet: '', adim: '' } });
  async function veli() {
    kok.innerHTML = '<div class="soluk">Yükleniyor…</div>';
    try { VT.L = (await liste('veli:')).map(r => r.veri).sort((a, b) => String(b.tarih).localeCompare(String(a.tarih))); } catch (e) { kok.innerHTML = bas('Veli Toplantısı') + `<div class="kart">${kurulumHata(e)}</div>`; return; }
    VT.M = VT.L[0] ? JSON.parse(JSON.stringify(VT.L[0])) : vtBos(); VT.adim = 0; VT.degisti = false; vtCiz();
  }
  const vtOgr = M => OGR.filter(o => !M.sinif || o.sinif === M.sinif).sort((a, b) => sinifSira(a.sinif, b.sinif) || (+a.no) - (+b.no));
  const vtK = (M, no) => M.katilim[no] || { var: false, veli: '', yakin: '' };
  function vtCiz() {
    const M = VT.M, a = VT.adim, O = vtOgr(M), sinifT = M.sinif || 'Tüm sınıflar';
    const alan = (k, ad, ek = '') => `<label>${ad}<input data-vt="${k}" value="${esc(M[k])}" ${ek}></label>`;
    let ic = '';
    if (a === 0) ic = `<div class="id-form">${alan('yil', 'Eğitim öğretim yılı')}<div><span class="id-et">Dönem</span><div class="cipler">${['1. dönem', '2. dönem', 'Dönem sonu', 'Olağanüstü'].map(d => `<button class="cip ${M.donem === d ? 'secili' : ''}" data-vtdonem="${d}">${d}</button>`).join('')}</div></div>${alan('baslik', 'Toplantı başlığı')}<label>Toplantı tarihi<input type="date" data-vt="tarih" value="${esc(M.tarih)}"></label>${alan('saat', 'Başlangıç saati', 'placeholder="14:00"')}
      <div><span class="id-et">Sınıf / kapsam</span><div class="cipler id-sinif"><button class="cip ${!M.sinif ? 'secili' : ''}" data-vtsinif="">Tüm sınıflar</button>${siniflar().map(s => `<button class="cip ${M.sinif === s ? 'secili' : ''}" style="border-color:${SVR[seviye(s)]}" data-vtsinif="${esc(s)}">${esc(s)}</button>`).join('')}</div></div>
      ${alan('yer', 'Toplantı yeri', 'placeholder="ör. Konferans salonu"')}${alan('baskan', 'Toplantı başkanı')}${alan('sayi', 'Duyuru / evrak sayısı', 'placeholder="isteğe bağlı"')}<label class="genis">Toplantı gündemi<textarea rows="7" data-vt="gundem">${esc(M.gundem)}</textarea></label></div>
      <div class="dugmeler" style="justify-content:flex-start"><button class="ikincil" data-vtyaz="plan">Plan ve gündem formunu yazdır</button></div>`;
    if (a === 1) ic = `<p>Öğretmenlere toplantının zamanını, yerini ve gündemini duyurmak için çıktı.</p>${alan('sayi', 'Duyuru sayısı / kayıt no')}<div class="dugmeler" style="justify-content:flex-start"><button class="birincil" data-vtyaz="ogretmen">Öğretmen duyurusunu yazdır / PDF</button></div>`;
    if (a === 2) ic = `<p>Veli davetinde toplantı zamanı, sınıf kapsamı (${esc(sinifT)}), yer ve gündem kullanılır; okulun iletişim kanalıyla iletebilirsiniz.</p>${alan('baslik', 'Davet başlığı')}<div class="dugmeler" style="justify-content:flex-start"><button class="birincil" data-vtyaz="davet">Veli davetini yazdır / PDF</button></div>`;
    if (a === 3) { const G = O.filter(o => !VT.ara || `${o.ad} ${o.no}`.toLocaleLowerCase(tr).includes(VT.ara.toLocaleLowerCase(tr)));
      ic = `<div class="id-satir"><input data-vtara="1" value="${esc(VT.ara)}" placeholder="Öğrenci ara"><span class="soluk">${O.filter(o => vtK(M, o.no).var).length} / ${O.length} veli katıldı</span><button class="ikincil" data-vtyaz="katilim" style="margin-left:auto">Katılım çizelgesini yazdır</button></div>
      <div class="id-kaydir" style="max-height:520px"><table class="ds-tablo"><tr><th>#</th><th>Sınıf / No</th><th>Öğrenci</th><th>Veli adı</th><th>Yakınlığı</th><th>Katıldı</th></tr>${G.map((o, i) => { const k = vtK(M, o.no); return `<tr><td>${i + 1}</td><td>${esc(o.sinif)} / ${esc(o.no)}</td><td>${esc(C.baslik(o.ad))}</td><td><input data-vtk="${esc(o.no)}:veli" value="${esc(k.veli)}" placeholder="Adı soyadı"></td><td><div class="cipler">${['Anne', 'Baba', 'Vasi', 'Diğer'].map(y => `<button class="cip mini ${k.yakin === y ? 'secili' : ''}" data-vty="${esc(o.no)}:${y}">${y}</button>`).join('')}</div></td><td><button class="id-tik ${k.var ? 'secili' : ''}" data-vtvar="${esc(o.no)}"><i></i></button></td></tr>`; }).join('') || '<tr><td colspan="6" class="soluk">Bu sınıfta öğrenci yok.</td></tr>'}</table></div>`; }
    if (a === 4) ic = `<div class="id-form"><label class="genis">Görüşülen konular<textarea rows="7" data-vt="konular" placeholder="Toplantıda ele alınan konular">${esc(M.konular)}</textarea></label><label class="genis">Alınan kararlar<textarea rows="7" data-vt="kararlar" placeholder="Karar, sorumlu ve gerekiyorsa hedef tarih">${esc(M.kararlar)}</textarea></label></div><div class="dugmeler" style="justify-content:flex-start"><button class="birincil" data-vtyaz="tutanak">Toplantı tutanağını yazdır / PDF</button></div>`;
    if (a === 5) { const g = M.gorusme;
      ic = `<div class="id-form"><label>Görüşülen öğrenci<input list="vtOgL" data-vtg="no" value="${esc(g.no)}" placeholder="Okul no ya da ad"></label><datalist id="vtOgL">${O.map(o => `<option value="${esc(o.no)}">${esc(C.baslik(o.ad))} · ${esc(o.sinif)}</option>`).join('')}</datalist>
        <label class="genis">Görüşme konusu<input data-vtg="konu" value="${esc(g.konu)}"></label><label class="genis">Görüşme özeti<textarea rows="4" data-vtg="ozet">${esc(g.ozet)}</textarea></label><label class="genis">Kararlaştırılan destek / izleme adımı<textarea rows="3" data-vtg="adim">${esc(g.adim)}</textarea></label></div>
        <div class="dugmeler" style="justify-content:flex-start"><button class="ikincil" data-vtyaz="gorusme">Bireysel görüşme formunu yazdır</button></div>
        <h3>Takip edilecek işler</h3>${M.takip.map((x, i) => `<div class="id-satir id-takip"><input data-vtt="${i}:is" value="${esc(x.is)}" placeholder="İş / karar"><input data-vtt="${i}:sorumlu" value="${esc(x.sorumlu)}" placeholder="Sorumlu"><input type="date" data-vtt="${i}:tarih" value="${esc(x.tarih)}"><div class="cipler">${['Bekliyor', 'Devam ediyor', 'Tamamlandı'].map(d => `<button class="cip mini ${x.durum === d ? 'secili' : ''}" data-vttd="${i}:${d}">${d}</button>`).join('')}</div><button class="bag" style="color:var(--kirmizi)" data-vttsil="${i}">Sil</button></div>`).join('')}
        <div class="dugmeler" style="justify-content:flex-start"><button class="ikincil" data-vtx="takipekle">+ Takip işi ekle</button>${M.takip.length ? '<button class="ikincil" data-vtyaz="takip">Takip çizelgesini yazdır</button>' : ''}</div>`; }
    if (a === 6) { const dv = M.devam || {}, n = Object.keys(dv).length, eslesen = O.filter(o => dv[o.no]).length;
      const sinifL = M.sinif ? [M.sinif] : [...new Set(O.map(o => o.sinif))].sort(sinifSira);
      ic = `<p>Her sınıf için sınıf öğretmenine verilecek dosya sırasıyla yazdırılır: <b>içindekiler kapağı</b>, <b>toplantı tutanağı</b>, <b>veli katılım imza sirküsü</b>, <b>fotoğraflı sınıf listesi</b>, <b>sınıf devamsızlık çizelgesi</b>, <b>sınıf kurallarımız</b> ve <b>öğretmen imza sirküsü</b> (haftalık ders programıyla). Katılan veliler 4. adımdaki çizelgeden gelir.</p>
        <div class="kart" style="margin:8px 0"><b>Devamsızlık listesi (e-Okul Excel)</b><div class="soluk kucuk" style="margin:4px 0 8px">e-Okul'dan aldığınız devamsızlık Excel'ini (.xls, .xlsx, .csv) yükleyin. Öğrenciler okul numarasından eşleştirilir; özürlü / özürsüz sütunları kendiliğinden bulunur.</div>
          <div class="id-satir"><label class="ikincil" style="cursor:pointer">Dosya seç<input type="file" data-vtdosya="1" accept=".xls,.xlsx,.csv,.html,.htm,.xml" multiple style="display:none"></label>
          <span class="soluk">${n ? `${n} öğrencinin devamsızlığı yüklü · bu kapsamda ${eslesen} / ${O.length} öğrenci eşleşti` : 'Henüz yüklenmedi'}</span>${n ? '<button class="bag" style="color:var(--kirmizi)" data-vtx="devamsil">Listeyi temizle</button>' : ''}</div></div>
        <div class="kart" style="margin:8px 0"><b>Sınıf öğretmenleri</b><div class="soluk kucuk" style="margin:4px 0 8px">Kapakta ve imza sirküsünde yazar. Boş bırakılırsa ders programında o sınıfın Rehberlik dersine giren öğretmen alınır.</div>
          <div class="vt-so">${sinifL.map(s => `<label><span>${esc(s)}</span><input data-vtso="${esc(s)}" value="${esc((M.so || {})[s] || '')}" placeholder="${esc(vtSO({ so: {} }, s) || 'Adı soyadı')}"></label>`).join('')}</div></div>
        <label class="genis" style="display:block;margin:8px 0">Sınıf kurallarımız <span class="soluk kucuk">(her satır bir kural)</span><textarea rows="6" data-vt="kurallar" style="width:100%">${esc(M.kurallar || VT_KURAL)}</textarea></label>
        <div class="id-satir"><span class="id-et">Sınıflar:</span><span>${esc(sinifL.join(', ') || '—')}</span></div>
        <div class="dugmeler" style="justify-content:flex-start"><button class="birincil" data-vtx="dosya"><svg class="dg-ik" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none;vertical-align:-3.5px;margin-right:6px"><path d="M7 9V4h10v5"/><rect x="3.5" y="9" width="17" height="8" rx="2" fill="currentColor" fill-opacity=".2"/><path d="M7 14.5h10V20H7z"/></svg>Sınıf dosyalarını yazdır</button><button class="ikincil" data-vtx="dosyafoto">Yalnız fotoğraflı listeler</button></div>`; }
    kok.innerHTML = bas('Veli Toplantısı', 'Plan, duyuru, davet, katılım çizelgesi, tutanak ve takip — okul içi hazırlık belgeleri.', '<button class="ikincil" data-vtx="yeni">+ Yeni toplantı</button><button class="birincil" data-vtx="kaydet">Kaydet</button>') +
      `<div class="kart"><span class="id-et">Kayıtlı toplantılar</span><div class="cipler">${VT.L.map(x => `<button class="cip ${x.id === M.id ? 'secili' : ''}" data-vtac="${x.id}">${esc(tGos(x.tarih))} · ${esc(x.sinif || 'Genel')} · ${esc(x.donem)}</button>`).join('') || '<span class="soluk kucuk">Kayıtlı toplantı yok.</span>'}</div></div>
      <div class="id-adimlar">${VT_ADIM.map((x, i) => `<button class="${a === i ? 'secili' : ''}" data-vtadim="${i}"><span>${i + 1}</span>${x}</button>`).join('')}</div>
      <div class="kart"><div class="id-satir" style="margin-bottom:8px"><b style="font-size:17px">${a + 1}. ${VT_ADIM[a]}</b><span class="durum-etiketi" style="margin-left:auto">${esc(M.yil)} · ${esc(sinifT)}</span></div>${ic}
        <div class="dugmeler"><button class="ikincil" data-vtadim="${Math.max(0, a - 1)}" ${a === 0 ? 'disabled' : ''}><ok-s class=t></ok-s> Geri</button><button class="birincil" data-vtadim="${Math.min(6, a + 1)}" ${a === 6 ? 'disabled' : ''}>Sonraki adım →</button></div></div>
      ${VT.L.some(x => x.id === M.id) ? '<div class="dugmeler"><button class="bag" style="color:var(--kirmizi)" data-vtx="sil">Bu toplantıyı sil</button></div>' : ''}
      <div class="soluk kucuk">Bu bölüm okul içi hazırlık şablonları üretir; MEB'in her toplantı için zorunlu tuttuğu tek tip bir form seti değildir. Veli telefonu gibi iletişim bilgileri kaydedilmez.</div><div id="idBilgi" class="id-bilgi"></div>`;
  }
  function vtYaz(tur) {
    const M = VT.M, O = vtOgr(M), sinifT = M.sinif || 'Tüm sınıflar', gun = `<ol>${M.gundem.split('\n').filter(Boolean).map(x => `<li>${esc(x)}</li>`).join('')}</ol>`, zaman = `${tGos(M.tarih)} günü saat ${esc(M.saat || '……')}`;
    const ust = `<p><b>Eğitim öğretim yılı:</b> ${esc(M.yil)} · <b>Dönem:</b> ${esc(M.donem)} · <b>Kapsam:</b> ${esc(sinifT)}<br><b>Tarih / saat:</b> ${zaman} · <b>Yer:</b> ${esc(M.yer || '……')}${M.sayi ? ` · <b>Sayı:</b> ${esc(M.sayi)}` : ''}</p>`;
    const mudur = `<div class="imza" style="justify-content:flex-end"><div>${esc(MUDUR)}<br>Okul Müdürü</div></div>`, cizgi = '<p>' + '.'.repeat(160) + '</p>';
    const D_ = {
      plan: ['Veli Toplantısı Plan ve Gündem Formu', ust + `<h2>Gündem</h2>${gun}<h2>Belge sırası</h2><ol><li>Toplantı planı ve gündem</li><li>Öğretmenlere duyuru</li><li>Veli daveti</li><li>Katılım çizelgesi</li><li>Toplantı tutanağı ve kararlar</li><li>Gerekirse bireysel görüşme ve takip çizelgesi</li></ol><div class="imza"><div>Hazırlayan</div><div>Onay<br>${esc(MUDUR)}</div></div>`],
      ogretmen: ['Öğretmenlere Toplantı Duyurusu', ust + `<p><b>Konu:</b> Veli toplantısı</p><p>Değerli öğretmenlerimiz,</p><p>${esc(M.yil)} eğitim öğretim yılı ${esc(M.donem)} ${M.sinif ? esc(M.sinif) + ' sınıfı' : ''} veli toplantısı ${zaman}'te ${esc(M.yer || '……')} adresinde yapılacaktır.</p><p>Toplantı öncesinde öğrencilerin akademik gelişim, devam durumu ve rehberlik gereksinimlerine ilişkin bilgilerin hazırlanması; görüşmelerde öğrenci mahremiyetinin korunması önemle rica olunur.</p><h2>Gündem</h2>${gun}` + mudur],
      davet: ['Veli Toplantısı Daveti', `<p><b>Konu:</b> ${esc(M.baslik)}</p><p>Sayın Velimiz,</p><p>Okulumuz ${esc(M.yil)} eğitim öğretim yılı ${esc(M.donem)} ${M.sinif ? esc(M.sinif) + ' sınıfı' : ''} veli toplantısı ${zaman}'te ${esc(M.yer || '……')} adresinde yapılacaktır.</p><p>Öğrencimizin eğitim sürecini değerlendirmek ve okul-aile iş birliğini güçlendirmek amacıyla toplantıya katılımınızı bekleriz.</p><h2>Gündem</h2>${gun}<p>Saygılarımızla,</p>` + mudur + `<p class="k" style="margin-top:12mm;border-top:1px dashed #000;padding-top:3mm">Davet tarafıma ulaşmıştır. Veli adı soyadı: ____________________ İmza: __________ Tarih: __________</p>`],
      katilim: ['Veli Toplantısı Katılım Çizelgesi', ust + `<p>Toplam öğrenci: ${O.length} · Katılan: ______</p><table><tr><th>#</th><th>Sınıf / No</th><th>Öğrenci</th><th>Veli adı soyadı</th><th>Yakınlığı</th><th style="width:30mm">İmza</th></tr>${O.map((o, i) => { const k = vtK(M, o.no); return `<tr><td>${i + 1}</td><td>${esc(o.sinif)} / ${esc(o.no)}</td><td>${esc(C.baslik(o.ad))}</td><td>${esc(k.veli)}</td><td>${esc(k.yakin)}</td><td></td></tr>`; }).join('')}</table>`],
      tutanak: ['Veli Toplantısı Tutanağı', ust + `<p>${zaman}'te ${esc(M.yer || '……')} adresinde yapılan toplantıya ilişkin tutanaktır.</p><h2>Gündem</h2>${gun}<h2>Görüşülen konular</h2><p>${esc(M.konular).replace(/\n/g, '<br>') || cizgi}</p><h2>Alınan kararlar</h2><p>${esc(M.kararlar).replace(/\n/g, '<br>') || cizgi}</p><div class="imza"><div>Toplantı başkanı<br>${esc(M.baskan)}</div><div>Yazman</div><div>Katılımcılar<br><span class="k">imza çizelgesi ektedir</span></div></div>`],
      gorusme: (() => { const g = M.gorusme, o = OGR.find(x => String(x.no) === String(g.no)) || {}; return ['Bireysel Veli Görüşme Formu', `<p><b>Öğrenci:</b> ${esc(o.ad ? C.baslik(o.ad) : g.no)} · <b>Sınıf / No:</b> ${esc(o.sinif || '')} / ${esc(g.no)}</p><p><b>Veli:</b> ${esc(vtK(M, g.no).veli || '……………………')} · <b>Tarih:</b> ${tGos(M.tarih)}</p><p><b>Görüşme konusu:</b> ${esc(g.konu || '……')}</p><h2>Görüşme özeti</h2><p>${esc(g.ozet).replace(/\n/g, '<br>') || cizgi}</p><h2>Kararlaştırılan destek / izleme adımı</h2><p>${esc(g.adim).replace(/\n/g, '<br>') || cizgi}</p><p class="k">Bu form öğrenciye ait kişisel değerlendirme içerebilir; yetkili okul personelince gizlilik içinde saklanmalıdır.</p><div class="imza"><div>Veli</div><div>Görüşmeyi yapan</div></div>`]; })(),
      takip: ['Toplantı Kararları Takip Çizelgesi', ust + `<table><tr><th>#</th><th>İş / karar</th><th>Sorumlu</th><th>Hedef tarih</th><th>Durum</th><th>Sonuç</th></tr>${M.takip.map((x, i) => `<tr><td>${i + 1}</td><td>${esc(x.is)}</td><td>${esc(x.sorumlu)}</td><td>${tGos(x.tarih)}</td><td>${esc(x.durum)}</td><td></td></tr>`).join('')}</table>`],
    }[tur];
    belgeGoster(belgeKabuk(D_[0], D_[1]), D_[0]);
  }
  // K-667: sınıf dosyası — gündem, katılan veliler, devamsızlık, fotoğraflı liste (sınıf sınıf)
  function vtSutun(satirlar) {
    const nz = x => String(x || '').toLocaleLowerCase(tr).replace(/\s+/g, ' ').trim();
    for (let i = 0; i < Math.min(satirlar.length, 40); i++) { const r = satirlar[i].map(nz), b = re => r.findIndex(c => re.test(c));
      const no = b(/^(okul ?)?no\.?$|okul numaras|^numara|öğrenci no/), oz = b(/özürsüz|ozursuz/), ol = b(/özürlü|ozurlu|raporlu/);
      if (no >= 0 && (oz >= 0 || ol >= 0)) return { i, no, oz, ol, top: b(/toplam/), ad: b(/ad/) }; }
    return null; }
  function vtDevamR110(satirlar) {   // e-Okul OOK08001R110 (Crystal): başlık satırı yok; türler sırayla, son hücre ÖZÜRSÜZ TOPLAM
    let h = -1; for (const r of satirlar.slice(0, 40)) { const i = r.findIndex(c => /ÖZÜRSÜZ TOPLAM/i.test(String(c || ''))); if (i >= 0) { h = i; break; } }
    if (h < 0) return null; const sayi = x => { const v = parseFloat(String(x || '').replace(',', '.')); return isNaN(v) ? 0 : v; }, R = {};
    for (const r of satirlar) { if (!/^\d+$/.test(String(r[0] || '').trim()) || !/^\d+$/.test(String(r[1] || '').trim()) || r.length <= h + 1) continue;
      let top = 0; for (let c = h; c < r.length - 1; c++) top += sayi(r[c]); const oz = sayi(r[r.length - 1]), ol = Math.max(0, Math.round((top - oz) * 10) / 10);
      R[String(r[1]).trim()] = { ol, oz, top: Math.round(top * 10) / 10 }; }
    return Object.keys(R).length ? { n: Object.keys(R).length, R } : null; }
  function vtDevamOku(satirlar) {
    const k = vtSutun(satirlar); if (!k) { const e = vtDevamR110(satirlar); if (e) return e; return { n: 0, hata: 'Başlık satırı bulunamadı (Okul No ve Özürlü / Özürsüz sütunları gerekli).' }; }
    const sayi = x => { const v = parseFloat(String(x || '').replace(',', '.').replace(/[^0-9.]/g, '')); return isNaN(v) ? 0 : v; }, R = {};
    for (const r of satirlar.slice(k.i + 1)) { const no = String(r[k.no] || '').replace(/\D/g, ''); if (!no) continue;
      const ol = k.ol >= 0 ? sayi(r[k.ol]) : 0, oz = k.oz >= 0 ? sayi(r[k.oz]) : 0; R[no] = { ol, oz, top: k.top >= 0 ? sayi(r[k.top]) || ol + oz : ol + oz }; }
    return { n: Object.keys(R).length, R }; }
  function vtImzaSirkusu(M, s, ilk) {   // Haftalık ders programı + Ders / Öğretmen / İmza (sınıf öğretmenine imzaya)
    const { S, liste } = vtDersler(s), P = PRG || {}, zil = ((P.zil || {}).normal || []).filter(z => parseInt(z.ders, 10) > 0);
    const GUN = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma'];
    const kisa = o => { const p = String(o).trim().split(/\s+/); return p.length > 1 ? C.baslik(p[0]).slice(0, 3) + '.' + p[p.length - 1].charAt(0).toLocaleUpperCase(tr) : C.baslik(o); };
    const dk = d => { const x = String(d).replace(/\s+(I{1,3}|IV|V)$/,'').trim(); return x.length > 16 ? x.split(/\s+/).map(w => w.length > 5 ? w.slice(0, 4) + '.' : w).join(' ') : x; };
    const so = vtSO(M, s), bas = `<div class="vt-ib"><div class="vt-ib-u">T.C.<br>İSTANBUL VALİLİĞİ<br>İl Milli Eğitim Müdürlüğü<br>Ümraniye Merkez Anadolu Lisesi</div>
      <div class="vt-ib-s"><span>Haftalık Ders Programı</span><b>${esc(s)}</b><span style="text-align:right">${tGos(bugun())}<br>${esc(MUDUR)}<br>Okul Müdürü</span></div></div>`;
    const izgara = zil.length ? `<table class="vt-t vt-dp"><tr><th>Gün / Saat</th>${zil.map(z => `<th>${esc(parseInt(z.ders, 10))}<br><small>${esc(z.bas)}<br>${esc(z.bit)}</small></th>`).join('')}</tr>${GUN.map((g, gi) => `<tr><th>${g}</th>${zil.map(z => { const h = S[`${gi}-${parseInt(z.ders, 10)}`]; return `<td>${h && h.ders ? `<b>${esc((h.ogretmen || []).map(o => kisa(String(o).replace(/\s+\d+$/, ''))).join(' '))}</b><br>${esc(dk(h.ders))}` : ''}</td>`; }).join('')}</tr>`).join('')}</table>` : '<div class="vt-not">Ders programı yüklenmediği için haftalık çizelge eklenemedi.</div>';
    const tablo = `<div class="vt-so-y">Sınıf Öğretmeni: <b>${esc(so ? C.baslik(so) : '……………………')}</b></div><table class="vt-t vt-imz"><tr><th>Ders</th><th>Öğretmen</th><th style="width:38mm">İmza</th></tr>${liste.map(([d, O]) => `<tr><td>${esc(d)}</td><td>${esc(O.map(o => C.baslik(o)).join(', '))}</td><td></td></tr>`).join('')}</table>`;
    return `<section class="vt-s${ilk ? '' : ' vt-yeni'}">${bas}${izgara}${tablo}</section>`;
  }
  const vtCssAl = () => `<style>.vt-yeni{break-before:page;page-break-before:always}.vt-bas{display:flex;align-items:baseline;gap:4mm;border-bottom:.6mm solid #13305a;padding:3mm 0 2mm;margin:2mm 0 4mm}.vt-bas b{font-size:18pt;color:#13305a}.vt-bas span{font-size:13pt;font-weight:700}.vt-bas small{margin-left:auto;color:#475569;font-size:9pt}
.vt-gun{font-size:12.5pt;line-height:1.9;padding-left:7mm}.vt-not{margin:3mm 0;padding:2mm 3mm;border-left:1.4mm solid #0e7490;background:#e3f6fa;font-size:10pt}
.vt-t{width:100%;border-collapse:collapse;font-size:10pt}.vt-t th{background:#13305a;color:#fff;padding:1.6mm;border:.3mm solid #0b2142}.vt-t td{border:.3mm solid #8fa3bf;padding:1.4mm 2mm}.vt-t td.c{text-align:center}.vt-t tr.vt-uy td{background:#fee2e2;font-weight:700}
.vt-kapak{min-height:200mm;display:flex;flex-direction:column;align-items:center;text-align:center;padding-top:12mm}.vt-kp-ust small{display:block;color:#475569;font-size:11pt;letter-spacing:.06em}.vt-kp-ust b{display:block;font-size:40pt;color:#13305a;margin:4mm 0 2mm}.vt-kp-ust span{font-size:15pt;font-weight:700;color:#0e7490;letter-spacing:.04em}
.vt-kp-ad{margin-top:22mm;font-size:24pt;font-weight:700;color:#b4232c;font-family:Georgia,'Times New Roman',serif;font-style:italic}.vt-kp-et{font-size:11pt;color:#475569;letter-spacing:.2em;text-transform:uppercase;margin-top:1mm}
.vt-kp-ic{margin-top:20mm;text-align:left;border:.4mm solid #13305a;border-radius:3mm;padding:7mm 12mm;min-width:120mm}.vt-kp-ic b{display:block;letter-spacing:.35em;font-size:13pt;color:#13305a;margin-bottom:3mm}.vt-kp-ic ol{margin:0;padding-left:7mm;font-size:14pt;line-height:2}.vt-kp-alt{margin-top:auto;padding-top:10mm;color:#475569;font-size:10pt}
.vt-h{font-size:12pt;color:#13305a;margin:5mm 0 2mm;border-bottom:.3mm solid #8fa3bf;padding-bottom:1mm}.vt-yazi{font-size:11pt;line-height:1.6;min-height:20mm}.vt-yazi i{display:block;height:8mm;border-bottom:.3mm dotted #8fa3bf}
.vt-bilgi th{background:#e8eef7;color:#13305a;text-align:left;width:32mm}.vt-imza{display:flex;justify-content:space-between;margin-top:14mm;text-align:center;font-weight:700}.vt-imza>div{min-width:60mm}.vt-imza small{font-weight:400;color:#475569}
.vt-tut .vt-ib-u{font-size:11pt}.vt-tut-b{text-align:center;font-weight:700;font-size:11pt;margin:8mm 0 6mm;line-height:1.5}.vt-tut-k{font-size:10.5pt;width:auto!important;margin:0 0 2mm!important}.vt-tut-k th{background:none!important;color:#000!important;text-align:left;font-weight:700;font-size:10.5pt!important;padding:1mm 6mm 1mm 0!important;white-space:nowrap;border:0!important}.vt-tut-k td{padding:1mm 0!important;background:none!important;border:0!important;font-size:10.5pt}
.vt-tut-h{font-size:11pt;margin:7mm 0 2mm}.vt-tut-h.u{text-decoration:underline}.vt-tut-g{font-size:11pt;line-height:1.55;margin:0;padding-left:7mm}.vt-tut-v{margin:1mm 0 0 7mm;font-size:11pt}.vt-tut-a{text-align:right;font-size:9pt;color:#475569;margin-top:6mm}
.vt-kur-ust{display:flex;align-items:center;gap:5mm;background:#1f2937;color:#fff;padding:4mm 6mm;border-radius:2mm}.vt-kur-ust img{width:22mm;height:22mm;border-radius:50%;background:#fff}.vt-kur-ust small{display:block;font-size:10pt;font-weight:700;letter-spacing:.06em}.vt-kur-ust b{display:block;font-size:26pt;line-height:1.05;letter-spacing:.02em}.vt-kur-ust span{display:block;font-size:9pt;letter-spacing:.12em;margin-top:1mm}.vt-kur-ust em{display:block;font-style:normal;font-size:8pt;letter-spacing:.2em;color:#cbd5e1;margin-top:1.5mm}
.vt-kur-l{display:grid;grid-template-columns:1fr 1fr;gap:4mm;margin:4mm 0}.vt-kur-l ol{margin:0;padding:0;list-style:none}.vt-kur-l li{display:flex;gap:2.5mm;align-items:flex-start;font-size:8.8pt;line-height:1.3;margin-bottom:2.2mm;break-inside:avoid}.vt-kur-l li i{font-style:normal;flex:none;width:7mm;height:7mm;border-radius:1.2mm;background:#374151;color:#fff;font-weight:800;font-size:10pt;display:grid;place-items:center}
.vt-kur-d{display:flex;align-items:center;justify-content:space-between;background:#1f2937;color:#fff;padding:2.5mm 5mm;border-radius:2mm;margin-top:2mm}.vt-kur-d b{font-size:15pt;letter-spacing:.04em}.vt-kur-d span{font-size:8.5pt;font-weight:700;max-width:60mm;text-align:right}.vt-kur-a{font-size:8.5pt;font-weight:700;margin:2mm 0;text-align:center}
.vt-kur-t{font-size:8.5pt}.vt-kur-t th{background:#374151;border-color:#1f2937}.vt-kur-n{font-size:7.8pt;color:#334155;margin:2mm 0;padding-left:5mm}.vt-kur-s{text-align:center;font-weight:800;font-size:12pt;letter-spacing:.06em;margin-top:3mm;color:#1f2937}
.vt-kural{font-size:13pt;line-height:2;padding-left:8mm}
.vt-vs-u{display:flex;align-items:center;justify-content:space-between;text-align:center;font-size:10.5pt;line-height:1.4}.vt-vs-u img{width:19mm;height:19mm;object-fit:contain}.vt-vs-b{text-align:center;font-weight:700;font-size:10.5pt;margin:4mm 0 3mm;line-height:1.5}.vt-vs-b span{font-size:13pt;letter-spacing:.08em;color:#13305a}.vt-vs-k{display:flex;justify-content:space-between;font-size:9.5pt;margin-bottom:2mm}.vt-vs-t{width:100%;border-collapse:collapse;font-size:9pt}.vt-vs-t th{background:#13305a;color:#fff;padding:1.5mm;text-align:left;font-weight:700}.vt-vs-t td{border:.25mm solid #94a3b8;height:5.6mm;padding:0 1.5mm}.vt-vs-t td:first-child{text-align:center;color:#475569}.vt-vs-t tr{break-inside:avoid}.vt-vs .vt-imza{margin-top:5mm}
.vt-ib{margin-bottom:3mm}.vt-ib-u{text-align:center;font-size:10pt;line-height:1.35}.vt-ib-s{display:grid;grid-template-columns:1fr auto 1fr;align-items:end;margin-top:2mm;font-size:9.5pt}.vt-ib-s b{font-size:13pt;padding:0 10mm}
.vt-dp{font-size:7.6pt;table-layout:fixed}.vt-dp th{font-size:8pt;padding:1mm}.vt-dp th small{font-weight:400;font-size:6.8pt}.vt-dp td{height:11mm;padding:.8mm 1mm;line-height:1.2;vertical-align:top}.vt-dp td b{font-size:7.6pt}
.vt-so-y{margin:5mm 0 2mm;font-size:11pt}.vt-imz td{height:8.5mm}
.vt-foto{display:grid;grid-template-columns:repeat(6,1fr);gap:3mm}.vt-foto>div{display:flex;flex-direction:column;align-items:center;text-align:center;break-inside:avoid;font-size:8.5pt;line-height:1.2}.vt-f{width:24mm;height:30mm;border:.3mm solid #8fa3bf;border-radius:1.5mm;overflow:hidden;display:flex;align-items:center;justify-content:center;background:#f1f5f9;margin-bottom:1mm}.vt-f img{width:100%;height:100%;object-fit:cover}.vt-f span{font-size:18pt;opacity:.4}.vt-foto b{font-size:9pt}</style>`;
  async function vtDosya(sadeceFoto) {
    const M = VT.M, O = vtOgr(M), dv = M.devam || {}, S = M.sinif ? [M.sinif] : [...new Set(O.map(o => o.sinif))].sort(sinifSira);
    if (!O.length) { uyar('Öğrenci listesi boş.'); return; }
    bilgi('Fotoğraflar yükleniyor…'); try { await C.fotolariYukle(O.map(o => String(o.no))); } catch (e) {} bilgi('');
    const F = (C.fotolar && C.fotolar()) || {}, zaman = `${tGos(M.tarih)}${M.saat ? ' · ' + esc(M.saat) : ''}${M.yer ? ' · ' + esc(M.yer) : ''}`;
    const gun = `<ol class="vt-gun">${String(M.gundem || '').split('\n').filter(Boolean).map(x => `<li>${esc(x)}</li>`).join('')}</ol>`;
    let ilk = true; const sayfa = (s, ad, ic) => { const h = `<section class="vt-s${ilk ? '' : ' vt-yeni'}"><div class="vt-bas"><b>${esc(s)}</b><span>${esc(ad)}</span><small>${esc(M.yil)} · ${esc(M.donem)} · ${zaman}</small></div>${ic}</section>`; ilk = false; return h; };
    const govde = S.map(s => { const L = O.filter(o => o.sinif === s); let h = '';
      if (!sadeceFoto) {
        const so = vtSO(M, s), kat = L.filter(o => vtK(M, o.no).var).length;
        h += `<section class="vt-s${ilk ? '' : ' vt-yeni'} vt-kapak"><div class="vt-kp-ust"><small>${esc(M.yil)} · ${esc(M.donem)}</small><b>${esc(s)} Sınıfı</b><span>Veli Toplantısı Sınıf Dosyası</span></div>
          <div class="vt-kp-ad">${esc(so ? C.baslik(so) : '')}</div><div class="vt-kp-et">Sınıf Öğretmeni</div>
          <div class="vt-kp-ic"><b>İÇİNDEKİLER</b><ol><li>Toplantı tutanağı</li><li>Veli katılım imza sirküsü</li><li>Fotoğraflı sınıf listesi</li><li>Sınıf devamsızlık çizelgesi</li><li>Sınıf kurallarımız</li><li>Öğretmen imza sirküsü</li></ol></div>
          <div class="vt-kp-alt">Ümraniye Merkez Anadolu Lisesi · ${zaman}</div></section>`; ilk = false;
        h += `<section class="vt-s vt-yeni vt-tut"><div class="vt-ib-u">T.C.<br>ÜMRANİYE KAYMAKAMLIĞI<br><b>Ümraniye Merkez Anadolu Lisesi</b></div>
          <div class="vt-tut-b">${esc(M.yil)} EĞİTİM ÖĞRETİM YILI<br>${esc(s)} SINIFI ${esc(String(M.donem || '').toLocaleUpperCase(tr))} VELİ TOPLANTI TUTANAĞIDIR</div>
          <table class="vt-tut-k"><tr><th>Toplantı Tarihi ve Saati:</th><td>${tGos(M.tarih)}${M.saat ? '  ' + esc(M.saat) : ''}</td></tr><tr><th>Toplantı Yeri:</th><td>${esc(M.yer || 'Öğrencinin kendi sınıfında')}</td></tr><tr><th>Sınıf Öğretmeni:</th><td>${esc(so ? C.baslik(so) : '')}</td></tr><tr><th>Sınıf mevcudu / katılan veli:</th><td>${L.length} / ${kat || '……'}</td></tr></table>
          <h3 class="vt-tut-h">GÜNDEM</h3><ul class="vt-tut-g">${String(M.gundem || VT_GUNDEM).split('\n').map(x => x.trim()).filter(Boolean).map(x => `<li>${esc(x)},</li>`).join('')}</ul><div class="vt-tut-v">Varsa eklenmek istenen maddeler:</div>
          <h3 class="vt-tut-h u">Gündem Maddelerinin Görüşülmesi:</h3><div class="vt-yazi">${M.konular ? esc(M.konular).replace(/\n/g, '<br>') : '<i></i><i></i><i></i><i></i><i></i><i></i><i></i>'}</div>
          ${M.kararlar ? `<h3 class="vt-tut-h u">Alınan Kararlar:</h3><div class="vt-yazi">${esc(M.kararlar).replace(/\n/g, '<br>')}</div>` : ''}
          <div class="vt-imza"><div>Yazman (Veli)<br><small>Adı soyadı / imza</small></div><div>${esc(so ? C.baslik(so) : '……………………')}<br><small>Sınıf Öğretmeni</small></div></div><div class="vt-tut-a">Arka sayfayı kullanabilirsiniz.</div></section>`;
        const vsN = Math.max(L.length + 12, 36);   // boş, antetli imza çizelgesi; gelen veliler elle yazar (fazladan satır)
        h += `<section class="vt-s vt-yeni vt-vs"><div class="vt-vs-u"><img src="${new URL('okul-logo.png', location.href).href}" alt=""><div>T.C.<br>ÜMRANİYE KAYMAKAMLIĞI<br><b>Ümraniye Merkez Anadolu Lisesi Müdürlüğü</b></div><img src="${new URL('okul-logo.png', location.href).href}" alt="" style="visibility:hidden"></div>
          <div class="vt-vs-b">${esc(M.yil)} EĞİTİM ÖĞRETİM YILI ${esc(s)} SINIFI ${esc(String(M.donem || '').toLocaleUpperCase(tr))} VELİ TOPLANTISI<br><span>VELİ KATILIM İMZA SİRKÜSÜ</span></div>
          <div class="vt-vs-k"><span>Toplantı tarihi: <b>${tGos(M.tarih)}${M.saat ? ' · ' + esc(M.saat) : ''}</b></span><span>Sınıf mevcudu: <b>${L.length}</b></span><span>Katılan veli: ……</span></div>
          <table class="vt-vs-t"><thead><tr><th style="width:9mm">Sıra</th><th>Öğrencinin adı soyadı</th><th>Velinin adı soyadı</th><th style="width:20mm">Yakınlığı</th><th style="width:30mm">Telefon</th><th style="width:28mm">İmza</th></tr></thead><tbody>${Array.from({ length: vsN }, (_, i) => `<tr><td>${i + 1}</td><td></td><td></td><td></td><td></td><td></td></tr>`).join('')}</tbody></table>
          <div class="vt-imza"><div></div><div>${esc(so ? C.baslik(so) : '……………………')}<br><small>Sınıf Öğretmeni</small></div></div></section>`;
      }
      h += sayfa(s, 'Fotoğraflı Öğrenci Listesi', `<div class="vt-foto">${L.map(o => `<div><div class="vt-f">${F[String(o.no)] ? `<img src="${F[String(o.no)]}" alt="">` : '<span>👤</span>'}</div><b>${esc(o.no)}</b><span>${esc(C.baslik(o.ad))}</span></div>`).join('')}</div>`);
      if (!sadeceFoto) {
        const dvL = L.map(o => ({ o, d: dv[String(o.no)] })), var_ = dvL.some(x => x.d);
        h += sayfa(s, 'Sınıf Devamsızlık Çizelgesi', var_ ? `<table class="vt-t"><tr><th>#</th><th>No</th><th>Öğrenci</th><th>Özürlü</th><th>Özürsüz</th><th>Toplam</th></tr>${dvL.map(({ o, d }, i) => { const z = d || { ol: 0, oz: 0, top: 0 }, uy = z.oz >= 10 || z.top >= 30;
          return `<tr class="${uy ? 'vt-uy' : ''}"><td>${i + 1}</td><td>${esc(o.no)}</td><td>${esc(C.baslik(o.ad))}</td><td class="c">${String(z.ol).replace('.', ',')}</td><td class="c">${String(z.oz).replace('.', ',')}</td><td class="c"><b>${String(z.top).replace('.', ',')}</b></td></tr>`; }).join('')}</table><div class="vt-not">Vurgulu satırlar: özürsüz devamsızlığı 10 gün ya da toplam devamsızlığı 30 gün ve üzeri olan öğrenciler.</div>` : '<div class="vt-not">Bu sınıf için devamsızlık listesi yüklenmedi.</div>');
        { const KL = String(M.kurallar || VT_KURAL).split('\n').map(x => x.trim()).filter(Boolean), yari = Math.ceil(KL.length / 2);
          h += `<section class="vt-s vt-yeni vt-kur"><div class="vt-kur-ust"><img src="${new URL('okul-logo.png', location.href).href}" alt=""><div><small>ÜMRANİYE MERKEZ ANADOLU LİSESİ</small><b>SINIF KURALLARIMIZ</b><span>DAHA İYİ BİR ÖĞRENME ORTAMI İÇİN · ${esc(s)}</span><em>SAYGI · SORUMLULUK · DİSİPLİN · BAŞARI</em></div></div>
            <div class="vt-kur-l">${[KL.slice(0, yari), KL.slice(yari)].map((P, j) => `<ol>${P.map((x, i) => `<li><i>${(j ? yari : 0) + i + 1}</i><span>${esc(x)}</span></li>`).join('')}</ol>`).join('')}</div>
            <div class="vt-kur-d"><b>DİSİPLİN HATIRLATMASI</b><span>Kurallara uymak bireysel değil, ortak sorumluluktur.</span></div><div class="vt-kur-a">Aşağıdaki davranışlar, Millî Eğitim Bakanlığı Ortaöğretim Kurumları Yönetmeliği'ne göre disiplin cezası gerektirir.</div>
            <table class="vt-t vt-kur-t"><tr><th>Davranış</th><th>Uygulanacak ceza</th><th>Yönetmelik dayanağı</th></tr>${VT_DISIPLIN.map(([a, b, c]) => `<tr><td>${esc(a)}</td><td class="c">${esc(b)}</td><td class="c">${esc(c)}</td></tr>`).join('')}</table>
            <ul class="vt-kur-n"><li>Disiplin cezası, fiilin niteliğine göre Okul Öğrenci Ödül ve Disiplin Kurulunda değerlendirilir.</li><li>Aynı fiilin tekrarı hâlinde, yönetmelikteki hükümler doğrultusunda bir derece daha ağır ceza uygulanabilir.</li><li>Bu sayfada yer alan hükümler, Millî Eğitim Bakanlığı Ortaöğretim Kurumları Yönetmeliği'nin 163 ve 164. maddelerine dayanmaktadır.</li></ul>
            <div class="vt-kur-s">DAHA İYİ BİR BUGÜN · DAHA GÜÇLÜ BİR YARIN</div></section>`; }
        h += vtImzaSirkusu(M, s, ilk); ilk = false;
      }
      return h; }).join('');
    const css = vtCssAl();
    belgeGoster(belgeKabuk(sadeceFoto ? 'Fotoğraflı Öğrenci Listeleri' : 'Veli Toplantısı Sınıf Dosyası', css + govde), sadeceFoto ? 'Fotoğraflı öğrenci listeleri' : 'Veli toplantısı sınıf dosyası');
  }
  async function vtTik(ev) {
    const b = ev.target.closest('button'); if (!b) return false; const d = b.dataset, M = VT.M, k = d.vtx;
    if (k === 'kaydet') { if (!M.tarih) { uyar('Toplantı tarihini seçin.'); return true; } try { await yaz('veli:' + M.id, M); VT.L = [JSON.parse(JSON.stringify(M)), ...VT.L.filter(x => x.id !== M.id)].sort((a, b) => String(b.tarih).localeCompare(String(a.tarih))); VT.degisti = false; vtCiz(); bilgi('Toplantı kaydedildi.', 'yesil'); } catch (e) { bilgi('Kaydedilemedi: ' + C.hataYaz(e), 'kirmizi'); } return true; }
    if (k === 'yeni') { if (VT.degisti && !await onayla('Kaydedilmemiş değişiklikler silinsin mi?')) return true; VT.M = vtBos(); VT.adim = 0; VT.degisti = false; vtCiz(); return true; }
    if (k === 'sil') { if (!await onayla('Bu toplantı kaydı silinsin mi?')) return true; const { error } = await C.sb.from('umal_idari').delete().eq('anahtar', 'veli:' + M.id); if (error) { uyar('Silinemedi: ' + C.hataYaz(error)); return true; } VT.L = VT.L.filter(x => x.id !== M.id); VT.M = VT.L[0] ? JSON.parse(JSON.stringify(VT.L[0])) : vtBos(); vtCiz(); return true; }
    if (k === 'dosya' || k === 'dosyafoto') { await vtDosya(k === 'dosyafoto'); return true; }
    if (k === 'devamsil') { M.devam = {}; VT.degisti = true; vtCiz(); return true; }
    if (k === 'takipekle') { M.takip.push({ is: '', sorumlu: '', tarih: '', durum: 'Bekliyor' }); VT.degisti = true; vtCiz(); return true; }
    if (d.vtac) { if (VT.degisti && !await onayla('Kaydedilmemiş değişiklikler silinsin mi?')) return true; VT.M = JSON.parse(JSON.stringify(VT.L.find(x => x.id === d.vtac))); VT.adim = 0; VT.degisti = false; vtCiz(); return true; }
    if (d.vtadim) { VT.adim = +d.vtadim; vtCiz(); window.scrollTo(0, 0); return true; }
    if (d.vtdonem) { M.donem = d.vtdonem; VT.degisti = true; vtCiz(); return true; }
    if (d.vtsinif != null) { M.sinif = d.vtsinif; VT.degisti = true; vtCiz(); return true; }
    if (d.vty) { const [n, y] = d.vty.split(':'); M.katilim[n] = { ...vtK(M, n), yakin: y }; VT.degisti = true; vtCiz(); return true; }
    if (d.vtvar) { const n = d.vtvar; M.katilim[n] = { ...vtK(M, n), var: !vtK(M, n).var }; VT.degisti = true; vtCiz(); return true; }
    if (d.vttd) { const [i, s] = d.vttd.split(':'); M.takip[+i].durum = s; VT.degisti = true; vtCiz(); return true; }
    if (d.vttsil) { M.takip.splice(+d.vttsil, 1); VT.degisti = true; vtCiz(); return true; }
    if (d.vtyaz) { if (d.vtyaz === 'gorusme' && !M.gorusme.no) { uyar('Önce görüşülen öğrenciyi seçin.'); return true; } vtYaz(d.vtyaz); return true; }
    return false;
  }
  function vtGirdi(ev) {
    const t = ev.target, d = t.dataset, M = VT.M; if (!M) return;
    if (d.vt) { M[d.vt] = t.value; VT.degisti = true; }
    if (d.vtk) { const [n, a] = d.vtk.split(':'); M.katilim[n] = { ...vtK(M, n), [a]: t.value }; VT.degisti = true; }
    if (d.vtg) { M.gorusme[d.vtg] = t.value; VT.degisti = true; }
    if (d.vtt) { const [i, a] = d.vtt.split(':'); M.takip[+i][a] = t.value; VT.degisti = true; }
    if (d.vtso) { M.so = M.so || {}; M.so[d.vtso] = t.value; VT.degisti = true; }
    if (d.vtara) { VT.ara = t.value; const c = t.selectionStart; vtCiz(); const y = kok.querySelector('[data-vtara]'); if (y) { y.focus(); y.setSelectionRange(c, c); } }
  }

  // ================================================================ ŞUBE ÖĞRETMENLER KURULU (K-740)
  // Ortaöğretim Kurumları Yönetmeliği: şubede derse giren öğretmenler, başkanlık müdür ya da görevlendirdiği müdür yardımcısı.
  const SK_GUNDEM = 'Açılış ve yoklama\nBir önceki şube öğretmenler kurulunda alınan kararların değerlendirilmesi\nŞubenin derslere göre genel başarı durumunun değerlendirilmesi\nBaşarısı düşük öğrencilerin belirlenmesi ve alınacak önlemler\nÖğrencilerin devam ve devamsızlık durumlarının görüşülmesi\nÖğrencilerin davranışları, sağlık, sosyal ve ruhsal gelişimleriyle ilgili gözlemlerin paylaşılması\nRehberlik servisine yönlendirilecek öğrencilerin belirlenmesi\nSosyal, kültürel ve sportif etkinlikler ile öğrencilerin bunlara katılımı\nÖğretmenler arasında ortak tutum ve iş birliği; ölçme ve değerlendirme uygulamaları\nDilek ve temenniler, kapanış';
  const SK = { L: [], M: null, degisti: false };
  const skBos = () => ({ id: 'sk' + uid(), yil: egitimYili(), donem: '1. dönem', toplanti: '1. toplantı', tarih: '', saat: '', yer: 'Öğrencinin kendi sınıfında', baskan: MUDUR, baskanUnvan: 'Okul Müdürü', siniflar: [], gundem: SK_GUNDEM, so: {} });
  async function sok() {
    kok.innerHTML = '<div class="soluk">Yükleniyor…</div>';
    try { SK.L = (await liste('sok:')).map(r => r.veri).sort((a, b) => String(b.tarih).localeCompare(String(a.tarih))); } catch (e) { kok.innerHTML = bas('Şube Öğretmenler Kurulu') + `<div class="kart">${kurulumHata(e)}</div>`; return; }
    SK.M = SK.L[0] ? JSON.parse(JSON.stringify(SK.L[0])) : skBos(); SK.degisti = false; skCiz();
  }
  function skCiz() {
    const M = SK.M, S = siniflar(), sec = new Set(M.siniflar || []), alan = (k, ad, ek = '') => `<label>${ad}<input data-sk="${k}" value="${esc(M[k] || '')}" ${ek}></label>`;
    const hedef = sec.size ? S.filter(x => sec.has(x)) : S;
    kok.innerHTML = bas('Şube Öğretmenler Kurulu', `${esc(M.yil)} · ${esc(M.donem)} · ${esc(M.toplanti)}${M.tarih ? ' · ' + tGos(M.tarih) : ''}`, '<button class="ikincil" data-skx="yeni">Yeni toplantı</button><button class="birincil" data-skx="kaydet">Kaydet</button>') +
      (SK.L.length ? `<div class="cipler" style="margin:4px 0 10px">${SK.L.map(x => `<button class="cip ${x.id === M.id ? 'secili' : ''}" data-skac="${esc(x.id)}">${esc(x.donem)} · ${esc(x.toplanti)}${x.tarih ? ' · ' + tGos(x.tarih) : ''}</button>`).join('')}</div>` : '') +
      `<div class="kart id-not"><b>Şube öğretmenler kurulu</b> şubede derse giren öğretmenlerden oluşur; okul müdürü ya da görevlendirdiği müdür yardımcısı başkanlık eder. Öğretmenler ve dersler ders programından gelir. Dosyada her şube için tutanak, katılım ve imza çizelgesi, öğrenci değerlendirme çizelgesi, sınıf başarı durumu çizelgesi (panele yüklenen notlardan), derse giren her öğretmen için öğrenci görüş formu, fotoğraflı öğrenci listesi ve (yüklenirse) devamsızlık çizelgesi vardır.</div>
      <div class="kart"><div class="id-form">${alan('yil', 'Eğitim öğretim yılı')}
        <div><span class="id-et">Dönem</span><div class="cipler">${['1. dönem', '2. dönem'].map(d => `<button class="cip ${M.donem === d ? 'secili' : ''}" data-skdonem="${d}">${d}</button>`).join('')}</div></div>
        <div><span class="id-et">Toplantı</span><div class="cipler">${['1. toplantı', '2. toplantı', 'Olağanüstü'].map(d => `<button class="cip ${M.toplanti === d ? 'secili' : ''}" data-sktop="${d}">${d}</button>`).join('')}</div></div>
        <label>Toplantı tarihi<input type="date" data-sk="tarih" value="${esc(M.tarih || '')}"></label>${alan('saat', 'Saat', 'placeholder="ör. 15:00"')}${alan('yer', 'Yer')}${alan('baskan', 'Kurul başkanı')}${alan('baskanUnvan', 'Başkanın unvanı', 'placeholder="Okul Müdürü / Müdür Yardımcısı"')}
        <label class="genis">Gündem<textarea rows="10" data-sk="gundem">${esc(M.gundem || SK_GUNDEM)}</textarea></label></div></div>
      <div class="kart"><span class="id-et" style="margin-top:0">Şubeler · ${sec.size ? sec.size + ' seçili' : 'hepsi (' + S.length + ')'}</span><div class="cipler id-sinif"><button class="cip ${!sec.size ? 'secili' : ''}" data-sksinif="">Tüm şubeler</button>${S.map(x => `<button class="cip ${sec.has(x) ? 'secili' : ''}" style="border-color:${SVR[seviye(x)]}" data-sksinif="${esc(x)}">${esc(x)}</button>`).join('')}</div>
        <span class="id-et">Sınıf rehber öğretmenleri <small class="soluk" style="font-weight:400">(ders programındaki Rehberlik dersinden; değiştirebilirsiniz)</small></span><div class="vt-so">${hedef.map(x => `<label><b>${esc(x)}</b><input data-skso="${esc(x)}" value="${esc((M.so || {})[x] || '')}" placeholder="${esc(C.baslik(vtSO({ so: {} }, x) || ''))}"></label>`).join('')}</div></div>
      ${(() => { const dv = M.devam || {}, n = Object.keys(dv).length, O_ = OGR.filter(o => hedef.includes(o.sinif)), es = O_.filter(o => dv[String(o.no)]).length;
        return `<div class="kart"><b>Devamsızlık listesi (e-Okul Excel)</b><div class="soluk kucuk" style="margin:4px 0 8px">e-Okul'dan aldığınız devamsızlık listesini (.xls, .xlsx, .csv) yükleyin; birden çok dosya (sınıf sınıf) birlikte seçilebilir. Öğrenciler okul numarasından eşleştirilir; her şubenin devamsızlık çizelgesi ŞÖK dosyasına eklenir.</div>
        <div class="id-satir"><label class="ikincil" style="cursor:pointer">Devamsızlık listesi yükle<input type="file" data-skdosya="1" accept=".xls,.xlsx,.csv,.html,.htm,.xml" multiple style="display:none"></label>
        <span class="soluk">${n ? `${n} öğrencinin devamsızlığı yüklü · seçili şubelerde ${es} / ${O_.length} öğrenci eşleşti${M.devamTarih ? ' · ' + esc(tGos(M.devamTarih)) : ''}` : 'Henüz yüklenmedi'}</span>${n ? '<button class="bag" style="color:var(--kirmizi)" data-skx="devamsil">Listeyi temizle</button>' : ''}</div></div>`; })()}
      ${(() => { const E = M.enot || {}, Ss = Object.keys(E).sort(sinifSira), sec_ = Ss.filter(x => hedef.includes(x));
        return `<div class="kart"><b>Not çizelgesi (e-Okul)</b><div class="soluk kucuk" style="margin:4px 0 8px">e-Okul'dan aldığınız şube not çizelgesini (OOK07003, .xls) yükleyin; birden çok dosya (sınıf sınıf) birlikte seçilebilir. Sınıf başarı durumu çizelgesi bu notlardan hazırlanır; dosyası yüklenmeyen şube için panele yüklenen sınav notları (Not Yükle) kullanılır.</div>
        <div class="id-satir"><label class="ikincil" style="cursor:pointer">Not çizelgesi yükle<input type="file" data-sknot="1" accept=".xls,.xlsx,.csv,.html,.htm,.xml" multiple style="display:none"></label>
        <span class="soluk">${Ss.length ? `${Ss.length} şubenin notu yüklü${sec_.length ? ' · seçili şubelerden: ' + sec_.map(x => esc(x)).join(', ') : ''}` : 'Henüz yüklenmedi'}</span>${Ss.length ? '<button class="bag" style="color:var(--kirmizi)" data-skx="notsil">Notları temizle</button>' : ''}</div></div>`; })()}
      <div class="kart"><b>Şube şube PDF</b><div class="soluk kucuk" style="margin:4px 0 8px">Büyük dosya yerine tek şubenin dosyasını açar: tutanak, imza çizelgesi, değerlendirme, görüş formları. Önizleme hızlı açılır, PDF birkaç saniyede hazır olur.</div><div class="dugmeler" style="justify-content:flex-start;margin:0 0 6px"><button class="birincil" data-sktum="1">Hepsini sırayla PDF yap · ${hedef.length} şube</button></div><div class="cipler">${hedef.map(x => `<button class="cip" data-sktek="${esc(x)}">${esc(x)}</button>`).join('')}</div></div>
      <div class="dugmeler dg-2" style="justify-content:flex-start"><button class="birincil" data-skx="dosya">ŞÖK dosyası · ${hedef.length} şube · PDF</button><button class="ikincil" data-skx="duyuru">Öğretmen duyurusu</button><button class="ikincil" data-skx="foto">Fotoğraflı öğrenci listesi</button><button class="ikincil" data-skx="gorus">Öğretmen görüş formları</button><button class="ikincil" data-skx="basari">Sınıf başarı durumu</button>${SK.L.some(x => x.id === M.id) ? '<button class="bag" style="color:var(--kirmizi)" data-skx="sil">Sil</button>' : ''}</div><div id="idBilgi" class="id-bilgi"></div>`;
  }
  const skBaslik = () => `<div class="vt-vs-u"><img src="${new URL('okul-logo.png', location.href).href}" alt=""><div>T.C.<br>ÜMRANİYE KAYMAKAMLIĞI<br><b>Ümraniye Merkez Anadolu Lisesi Müdürlüğü</b></div><img src="${new URL('okul-logo.png', location.href).href}" alt="" style="visibility:hidden"></div>`;
  const skBaslikSinif = s => skBaslik().replace(/<img [^>]*style="visibility:hidden">/, `<div style="min-width:19mm;padding:1.5mm 3mm;border:.7mm solid #13305a;border-radius:2mm;color:#13305a;text-align:center;line-height:1"><div style="font-size:26pt;font-weight:800;white-space:nowrap">${esc(s)}</div><div style="font-size:7.5pt;font-weight:700;letter-spacing:.4mm;margin-top:1mm">ŞUBESİ</div></div>`);
  // fotoğraflı öğrenci listesi (ŞÖK dosyasında değerlendirme çizelgesinden sonra; ayrıca tek başına yazdırılabilir)
  const skFotoSayfa = (M, s, L, F, yeni) => `<section class="vt-s${yeni ? ' vt-yeni' : ''}">${skBaslik()}<div class="vt-vs-b">${esc(M.yil)} · ${esc(s)} ŞUBE ÖĞRETMENLER KURULU<br><span>FOTOĞRAFLI ÖĞRENCİ LİSTESİ</span></div><div class="vt-vs-k"><span>Şube mevcudu: <b>${L.length}</b></span><span>${esc(M.donem || '')} · ${esc(M.toplanti || '')}</span></div>
    <div class="vt-foto">${L.map(o => `<div><div class="vt-f">${F[String(o.no)] ? `<img src="${F[String(o.no)]}" alt="">` : ''}</div><b>${esc(o.no)}</b><span>${esc(C.baslik(o.ad))}</span></div>`).join('')}</div></section>`;
  // derse giren her öğretmen için öğrenci görüş formu (ders programındaki ders ve öğretmenlerden)
  const skBransSvg = d => { const k = String(d || '').toLocaleLowerCase(tr), S = (r, c) => ({ r, c }), g = [
      [/fizik/, S('<circle cx="100" cy="100" r="9" fill="currentColor"/><ellipse cx="100" cy="100" rx="80" ry="28"/><ellipse cx="100" cy="100" rx="80" ry="28" transform="rotate(60 100 100)"/><ellipse cx="100" cy="100" rx="80" ry="28" transform="rotate(120 100 100)"/>', '#1d4ed8')],
      [/kimya/, S('<path d="M82 30h36M88 30v45L52 160a8 8 0 0 0 7 11h82a8 8 0 0 0 7-11L112 75V30"/><path d="M66 130h68"/><circle cx="92" cy="148" r="5"/><circle cx="110" cy="140" r="4"/><circle cx="102" cy="156" r="3"/><path d="M150 40l14 8v16l-14 8-14-8V48z"/>', '#0f766e')],
      [/biyoloji/, S('<path d="M70 20c0 40 60 40 60 80s-60 40-60 80"/><path d="M130 20c0 40-60 40-60 80s60 40 60 80"/><path d="M80 40h40M90 60h20M80 80h40M80 120h40M90 140h20M80 160h40"/>', '#15803d')],
      [/matematik|geometri/, S('<path d="M30 160L100 40l70 120z"/><circle cx="100" cy="120" r="30"/><text x="100" y="128" text-anchor="middle" font-size="28" font-family="serif" fill="currentColor" stroke="none">π</text><path d="M30 175h140"/>', '#b45309')],
      [/edebiyat|türk dili|dil ve anlatım/, S('<path d="M100 60c-20-12-45-14-70-10v110c25-4 50-2 70 10 20-12 45-14 70-10V50c-25-4-50-2-70 10z"/><path d="M100 60v110"/><path d="M150 20c-20 20-35 45-40 70l8-4c10-22 22-42 36-58z"/>', '#9f1239')],
      [/tarih|inkılap/, S('<path d="M40 50h120l-10-15H50z"/><path d="M45 50h110v10H45zM45 160h110v10H45zM35 170h130v10H35z"/><path d="M60 60v100M80 60v100M100 60v100M120 60v100M140 60v100"/>', '#92400e')],
      [/coğrafya/, S('<circle cx="100" cy="100" r="70"/><ellipse cx="100" cy="100" rx="30" ry="70"/><path d="M30 100h140M40 65h120M40 135h120"/>', '#0369a1')],
      [/ingilizce|almanca|fransızca|arapça|yabancı/, S('<path d="M30 40h90a10 10 0 0 1 10 10v45a10 10 0 0 1-10 10H70l-25 20v-20H30a10 10 0 0 1-10-10V50a10 10 0 0 1 10-10z"/><path d="M90 115h70a10 10 0 0 1 10 10v35a10 10 0 0 1-10 10h-10v18l-22-18H90a10 10 0 0 1-10-10z"/><text x="72" y="84" text-anchor="middle" font-size="30" font-family="serif" fill="currentColor" stroke="none">Aa</text>', '#4338ca')],
      [/din kült|ahlak|peygamber|kuran/, S('<path d="M100 75L40 55v95l60 20 60-20V55z"/><path d="M100 75v95"/><path d="M55 175l45-25 45 25"/>', '#115e59')],
      [/felsefe|psikoloji|sosyoloji|mantık/, S('<circle cx="100" cy="85" r="45"/><path d="M85 130v20h30v-20M88 160h24M92 170h16"/><path d="M90 95l10-20 10 20"/>', '#6b21a8')],
      [/beden|spor/, S('<circle cx="100" cy="95" r="55"/><path d="M100 40v110M45 95h110M62 55c25 20 25 60 0 80M138 55c-25 20-25 60 0 80"/><path d="M30 175h140"/>', '#c2410c')],
      [/müzik/, S('<path d="M70 150V50l80-20v100"/><ellipse cx="55" cy="150" rx="16" ry="12"/><ellipse cx="135" cy="130" rx="16" ry="12"/><path d="M70 75l80-20"/>', '#be185d')],
      [/görsel|resim|sanat/, S('<path d="M100 30c-45 0-75 30-75 65 0 30 25 45 45 40 15-4 10 20 30 25 45 10 75-25 75-60 0-40-30-70-75-70z"/><circle cx="65" cy="80" r="9"/><circle cx="95" cy="60" r="9"/><circle cx="130" cy="70" r="9"/><circle cx="140" cy="105" r="9"/>', '#a21caf')],
      [/bilişim|bilgisayar|yazılım|kodlama/, S('<rect x="30" y="40" width="140" height="95" rx="6"/><path d="M80 160h40M100 135v25"/><path d="M80 75l-18 15 18 15M120 75l18 15-18 15M108 70l-16 40"/>', '#0e7490')],
      [/sağlık|trafik/, S('<path d="M100 165S35 125 35 80a32 32 0 0 1 65-12 32 32 0 0 1 65 12c0 45-65 85-65 85z"/><path d="M100 85v35M82 102h36"/>', '#b91c1c')]],
    b = (g.find(([r]) => r.test(k)) || [0, S('<path d="M100 60c-20-12-45-14-70-10v110c25-4 50-2 70 10 20-12 45-14 70-10V50c-25-4-50-2-70 10z"/><path d="M100 60v110"/>', '#334155')])[1];
    return { c: b.c, svg: `<svg viewBox="0 0 200 200" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${b.r}</svg>` }; };
  const skGorusSayfalari = (M, s, L) => { const { liste: Ls } = vtDersler(s), teslimSO = C.baslik((M.so || {})[s] || vtSO({ so: {} }, s) || ''), sat = Array.from({ length: 18 }, () => '<div style="height:9mm;border-bottom:1px solid #9aa6b8"></div>').join('');
    return Ls.flatMap(([d, O]) => (O.length ? O : ['']).map(o => [d, o])).map(([d, o]) => `<section class="vt-s vt-yeni">${skBaslik()}<div class="vt-vs-b">${esc(M.yil)} · ${esc(s)} ŞUBE ÖĞRETMENLER KURULU<br><span>${esc(String(d).toLocaleUpperCase(tr))} ÖĞRETMENİ · ÖĞRENCİ GÖRÜŞ FORMU</span></div>
      <div style="height:1.2mm;background:${skBransSvg(d).c};opacity:.55;margin:1mm 0 2mm;-webkit-print-color-adjust:exact;print-color-adjust:exact"></div>
      <div class="vt-vs-k"><span>Öğretmen: <b>${esc(o ? C.baslik(o) : '……………………')}</b></span><span>Ders: <b>${esc(d)}</b></span><span>${esc(M.donem || '')} · ${esc(M.toplanti || '')}</span></div>
      <div style="margin:3mm 0 0;padding:1.6mm 3.5mm;border:.35mm solid #22a7d9;border-radius:1.5mm;background:#eef8fd;font-size:10.5pt;-webkit-print-color-adjust:exact;print-color-adjust:exact">Doldurduktan sonra teslim edilecek öğretmen: <b>${esc(teslimSO || '……………………')}</b> <span style="color:#555">(Sınıf Rehber Öğretmeni)</span></div>
      <div style="margin:4mm 0 2mm;font-size:11pt;line-height:1.45">Sınıfta dikkatinizi çeken, olumlu ya da olumsuz davranış sergileyen, özellikle belirtmek istediğiniz öğrencilerle ilgili görüşlerinizi aşağıya yazınız.</div>
      <div style="position:relative;border:1px solid #9aa6b8;padding:0 4mm 2mm;overflow:hidden">${(B => `<img alt="" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(B.svg.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" color="${B.c}" `).replace(/currentColor/g, B.c))}" style="position:absolute;left:0;right:0;top:0;bottom:0;margin:auto;width:120mm;height:120mm;opacity:.09;pointer-events:none">`)(skBransSvg(d))}<div style="position:relative">${sat}</div></div>
      <div class="vt-imza"><div></div><div>${esc(o ? C.baslik(o) : '……………………')}<br><small>${esc(d)} Öğretmeni · İmza</small></div></div></section>`).join(''); };
  async function skNotlarAl(hedef) {   // Not Yükle (umal_not) kayıtları; idare hepsini görür. Yoksa boş.
    try { const { data, error } = await C.sb.from('umal_not').select('sinif,ders,sinav,notlar').in('sinif', hedef); return error ? [] : (data || []); } catch (e) { return []; } }
  const skBasariEokul = (M, s, L, E) => { const nk = x => String(x || '').toLocaleUpperCase(tr).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim(), db = x => C.baslik(x).replace(/ (Ve|İle|Ya Da) /g, m => m.toLocaleLowerCase(tr)).replace(/\/(\S)/g, (m, h) => '/' + h.toLocaleUpperCase(tr)), f1 = x => x == null ? '' : x.toFixed(1).replace('.', ','), { liste: Ls } = vtDersler(s);
    const ogt = d => { const k = nk(d), re = /YABANCI DIL/.test(k) ? /INGILIZCE|ALMANCA|FRANSIZCA|YABANCI/ : /GORSEL SANAT|MUZIK/.test(k) ? /GORSEL|MUZIK/ : null;
      const x = Ls.find(([p]) => nk(p) === k) || Ls.find(([p]) => re ? re.test(nk(p)) : (nk(p).includes(k) || k.includes(nk(p)))); return x ? x[1].map(o => C.baslik(o)).join(', ') : ''; };
    const no = new Set(L.map(o => String(o.no))), O = Object.entries(E.ogr).filter(([k]) => no.has(k) || !L.length), zayif = {};
    const satir = E.dersler.map((d, j) => { const v = O.map(([k, a]) => [k, a[j]]).filter(([, x]) => x != null), n = v.length, bs = v.filter(([, x]) => x < 50); bs.forEach(([k]) => (zayif[k] = zayif[k] || []).push(db(d)));
      return { d: db(d), og: ogt(d), n, ort: n ? v.reduce((a, [, x]) => a + x, 0) / n : null, bs: bs.length, yuz: n ? Math.round((n - bs.length) / n * 100) : null }; });
    const gn = satir.filter(x => x.ort != null), genel = gn.length ? gn.reduce((a, x) => a + x.ort, 0) / gn.length : null, ad = Object.fromEntries(L.map(o => [String(o.no), o]));
    const zs = O.map(([k]) => (zayif[k] || []).length), z2 = zs.filter(x => x === 2).length, z3 = zs.filter(x => x === 3).length, z4 = zs.filter(x => x > 3).length;
    const dus = O.filter(([k]) => (zayif[k] || []).length >= 2).map(([k]) => ({ k, z: zayif[k] })).sort((a, b) => b.z.length - a.z.length || (+a.k) - (+b.k));
    return `<section class="vt-s vt-yeni">${skBaslik()}<div class="vt-vs-b">${esc(M.yil)} · ${esc(s)} ŞUBE ÖĞRETMENLER KURULU<br><span>SINIF BAŞARI DURUMU ÇİZELGESİ</span></div><div class="vt-vs-k"><span>Şube mevcudu: <b>${L.length || O.length}</b></span><span>${esc(M.donem || '')}</span><span>Şube genel ortalaması: <b>${f1(genel) || '……'}</b></span></div>
      <table class="vt-t sk-deg" style="--rh:5.8mm"><thead><tr><th style="width:8mm">#</th><th>Ders</th><th>Öğretmen</th><th style="width:18mm">Ders ort.</th><th style="width:16mm">Not girilen</th><th style="width:15mm">50 altı</th><th style="width:16mm">Başarı %</th></tr></thead><tbody>
      ${satir.map((x, i) => `<tr class="${x.yuz != null && x.yuz < 70 ? 'vt-uy' : ''}"><td class="c">${i + 1}</td><td>${esc(x.d)}</td><td>${esc(x.og)}</td><td class="c"><b>${f1(x.ort)}</b></td><td class="c">${x.n || ''}</td><td class="c">${x.n ? x.bs : ''}</td><td class="c">${x.yuz == null ? '' : '%' + x.yuz}</td></tr>`).join('')}</tbody></table>
      <div class="vt-not">Notlar e-Okul şube not çizelgesinden alındı${E.tarih ? ' (' + esc(tGos(E.tarih)) + ')' : ''}; 50 altı başarısız sayılır. Vurgulu satırlar: başarı oranı %70'in altında olan dersler.${E.eksik && E.eksik.length ? ' Notu olmayan dersler: ' + esc(E.eksik.map(x => db(x)).join(', ')) + '.' : ''}<br><b>2 zayıfı olan: ${z2} · 3 zayıfı olan: ${z3} · 3'ten fazla zayıfı olan: ${z4}</b></div>
      ${dus.length ? `<h3 class="vt-tut-h">İki ve daha çok dersten başarısız öğrenciler (${dus.length})</h3><table class="vt-t sk-deg" style="--rh:5.2mm"><thead><tr><th style="width:13mm">No</th><th style="width:56mm">Adı soyadı</th><th>50 altı dersler</th></tr></thead><tbody>${dus.map(({ k, z }) => `<tr><td class="c">${esc(k)}</td><td>${esc(ad[k] ? C.baslik(ad[k].ad) : '')}</td><td>${esc(z.join(', '))} <b>(${z.length})</b></td></tr>`).join('')}</tbody></table>` : ''}</section>`; };
  const skBasariSayfa = (M, s, L, NT) => { if (M.enot && M.enot[s]) return skBasariEokul(M, s, L, M.enot[s]); const nk = x => String(x || '').toLocaleUpperCase(tr).replace(/\s+/g, ' ').trim(), say = v => { const x = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(x) && x >= 0 && x <= 100 ? x : null; };
    const no = new Set(L.map(o => String(o.no))), Ns = (NT || []).filter(n => n.sinif === s), { liste: Ls } = vtDersler(s), hr = d => /rehberlik|ders\s*d[ıi]ş[ıi]|kul[üu]p|sosyal etkinlik|nöbet/i.test(d);
    const R = Ls.filter(([d]) => !hr(d)).map(([d, O]) => ({ d, O, N: Ns.filter(n => nk(n.ders) === nk(d)) }));
    Ns.filter(n => !R.some(r => r.N.includes(n))).forEach(n => { const r = R.find(x => nk(x.d) === nk(n.ders)); if (r) r.N.push(n); else R.push({ d: n.ders, O: [], N: [n] }); });
    const K = Math.min(3, Math.max(0, ...R.map(r => r.N.length))), f1 = x => x == null ? '' : x.toFixed(1).replace('.', ','), zayif = {};
    const satir = R.map(r => { const N = r.N.slice().sort((a, b) => String(a.sinav).localeCompare(String(b.sinav), tr)), puan = {};
      const sOrt = N.map(n => { const v = Object.entries(n.notlar || {}).filter(([k]) => no.has(k)).map(([k, x]) => { const y = say(x); if (y != null) (puan[k] = puan[k] || []).push(y); return y; }).filter(y => y != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; });
      const og = Object.entries(puan).map(([k, v]) => [k, v.reduce((a, b) => a + b, 0) / v.length]), n = og.length, bs = og.filter(([, v]) => v < 50);
      bs.forEach(([k]) => (zayif[k] = zayif[k] || []).push(r.d));
      return { r, N, sOrt, n, ort: n ? og.reduce((a, [, v]) => a + v, 0) / n : null, bs: bs.length, yuz: n ? Math.round((n - bs.length) / n * 100) : null }; });
    const varNot = satir.some(x => x.n), dus = L.filter(o => (zayif[String(o.no)] || []).length >= 2).map(o => ({ o, z: zayif[String(o.no)] })).sort((a, b) => b.z.length - a.z.length || (+a.o.no) - (+b.o.no));
    const gn = satir.filter(x => x.ort != null), genel = gn.length ? gn.reduce((a, x) => a + x.ort, 0) / gn.length : null;
    const bas = Array.from({ length: Math.max(K, varNot ? 0 : 2) }, (_, i) => `<th style="width:17mm">${i + 1}. sınav ort.</th>`).join('');
    return `<section class="vt-s vt-yeni">${skBaslik()}<div class="vt-vs-b">${esc(M.yil)} · ${esc(s)} ŞUBE ÖĞRETMENLER KURULU<br><span>SINIF BAŞARI DURUMU ÇİZELGESİ</span></div><div class="vt-vs-k"><span>Şube mevcudu: <b>${L.length}</b></span><span>${esc(M.donem || '')}</span><span>Şube genel ortalaması: <b>${f1(genel) || '……'}</b></span></div>
      <table class="vt-t sk-deg" style="--rh:6mm"><thead><tr><th style="width:8mm">#</th><th>Ders</th><th>Öğretmen</th>${bas}<th style="width:17mm">Ders ort.</th><th style="width:15mm">Not girilen</th><th style="width:15mm">50 altı</th><th style="width:15mm">Başarı %</th></tr></thead><tbody>
      ${satir.map((x, i) => `<tr class="${x.yuz != null && x.yuz < 70 ? 'vt-uy' : ''}"><td class="c">${i + 1}</td><td>${esc(x.r.d)}</td><td>${esc(x.r.O.map(o => C.baslik(o)).join(', '))}</td>${Array.from({ length: Math.max(K, varNot ? 0 : 2) }, (_, j) => `<td class="c" title="${esc((x.N[j] || {}).sinav || '')}">${f1(x.sOrt[j])}</td>`).join('')}<td class="c"><b>${f1(x.ort)}</b></td><td class="c">${x.n || ''}</td><td class="c">${x.n ? x.bs : ''}</td><td class="c">${x.yuz == null ? '' : '%' + x.yuz}</td></tr>`).join('')}</tbody></table>
      ${varNot ? `<div class="vt-not">Notlar panele yüklenen sınav notlarından (Not Yükle) hesaplandı. Öğrencinin ders puanı o dersteki sınavlarının ortalamasıdır; 50 altı başarısız sayılır. Vurgulu satırlar: başarı oranı %70'in altında olan dersler.</div>
      ${dus.length ? `<h3 class="vt-tut-h">İki ve daha çok dersten başarısız öğrenciler (${dus.length})</h3><table class="vt-t sk-deg" style="--rh:5.4mm"><thead><tr><th style="width:13mm">No</th><th style="width:58mm">Adı soyadı</th><th>50 altı dersler</th></tr></thead><tbody>${dus.map(({ o, z }) => `<tr><td class="c">${esc(o.no)}</td><td>${esc(C.baslik(o.ad))}</td><td>${esc(z.join(', '))} <b>(${z.length})</b></td></tr>`).join('')}</tbody></table>` : ''}`
      : '<div class="vt-not">Panelde bu şube için yüklü sınav notu yok; çizelge öğretmenlerce elle doldurulabilir.</div>'}</section>`; };
  const skDevamSayfa = (M, s, L) => { const dv = M.devam || {}; if (!Object.keys(dv).length) return '';
    const dvL = L.map(o => ({ o, d: dv[String(o.no)] })), var_ = dvL.some(x => x.d);
    return `<section class="vt-s vt-yeni">${skBaslik()}<div class="vt-vs-b">${esc(M.yil)} · ${esc(s)} ŞUBE ÖĞRETMENLER KURULU<br><span>SINIF DEVAMSIZLIK ÇİZELGESİ</span></div><div class="vt-vs-k"><span>Şube mevcudu: <b>${L.length}</b></span><span>e-Okul listesi${M.devamTarih ? ': ' + esc(tGos(M.devamTarih)) : ''}</span></div>
    ${var_ ? `<table class="vt-t sk-deg" style="--rh:5.4mm"><thead><tr><th style="width:8mm">#</th><th style="width:13mm">No</th><th>Adı soyadı</th><th style="width:20mm">Özürlü</th><th style="width:20mm">Özürsüz</th><th style="width:20mm">Toplam</th></tr></thead><tbody>${dvL.map(({ o, d }, i) => { const z = d || { ol: 0, oz: 0, top: 0 }, uy = z.oz >= 10 || z.top >= 30;
      return `<tr class="${uy ? 'vt-uy' : ''}"><td class="c">${i + 1}</td><td class="c">${esc(o.no)}</td><td>${esc(C.baslik(o.ad))}</td><td class="c">${String(z.ol).replace('.', ',')}</td><td class="c">${String(z.oz).replace('.', ',')}</td><td class="c"><b>${String(z.top).replace('.', ',')}</b></td></tr>`; }).join('')}</tbody></table><div class="vt-not">Vurgulu satırlar: özürsüz devamsızlığı 10 gün ya da toplam devamsızlığı 30 gün ve üzeri olan öğrenciler.</div>` : '<div class="vt-not">Yüklenen listede bu şubenin öğrencisi yok.</div>'}</section>`; };
  function skNotR104(satirlar) {   // e-Okul OOK07003 şube not çizelgesi (Crystal): başlık hücresinde dersler alt alta, not sütunları aynı sırayla
    const sayi = x => { const v = parseFloat(String(x == null ? '' : x).replace(',', '.')); return isFinite(v) && v >= 0 && v <= 100 ? v : null; };
    let h = -1, D = []; for (const r of satirlar.slice(0, 8)) { const i = r.findIndex(c => { const L = String(c || '').split(/\n+/).map(x => x.trim()).filter(Boolean); return L.length >= 3 && !/ÖZÜRSÜZ|Özürsüz/.test(c) && L.every(x => !/\d/.test(x)); }); if (i >= 0) { h = i; D = String(r[i]).split(/\n+/).map(x => x.trim()).filter(Boolean); break; } }
    if (h < 0) return null; let sb = ''; for (const r of satirlar.slice(0, 12)) { const m = String(r[0] || '').match(/(\d+)\.\s*Sınıf\s*\/\s*([A-ZÇĞİÖŞÜ]+)\s*Şube/i); if (m) { sb = m[1] + '-' + m[2].toLocaleUpperCase(tr); break; } }
    const O = {}, G = {}; let K = 0, g = -1, onc = 1e9; for (const r of satirlar) { if (!/^\d+$/.test(String(r[0] || '').trim()) || !/^\d+$/.test(String(r[1] || '').trim())) continue; const sr = +r[0]; if (sr <= onc) g++; onc = sr; const v = r.slice(h).map(sayi); while (v.length && v[v.length - 1] == null) v.pop(); if (!v.length) continue; K = Math.max(K, v.length); O[String(r[1]).trim()] = v; G[String(r[1]).trim()] = g; }
    if (!Object.keys(O).length || !K) return null; K = Math.min(K, D.length); return { dersler: D.slice(0, K), eksik: D.slice(K), ogr: O, grup: G, sinif: sb }; }
  async function skNotDosya(ev) {
    const t = ev.target, M = SK.M; if (!t.files || !t.files.length || !M) return; let hata = '', top = 0; const yeni = {};
    for (const f of t.files) { try { const sat = /\.xlsx$/i.test(f.name) ? await C.xlsxSatirlar(f) : await C.xlsSatirlar(f), r = skNotR104(sat); if (!r) { hata = `${f.name}: e-Okul not çizelgesi (OOK07003) biçimi tanınmadı.`; continue; }
        const GS = {}; Object.keys(r.ogr).forEach(no => { const o = OGR.find(x => String(x.no) === no), c = GS[r.grup[no]] = GS[r.grup[no]] || {}; if (o) c[o.sinif] = (c[o.sinif] || 0) + 1; });
        const gs = gi => { const c = GS[gi] || {}, en = Object.keys(c).sort((a, b) => c[b] - c[a])[0]; return en || (gi === 0 ? r.sinif : ''); };
        Object.entries(r.ogr).forEach(([no, v]) => { const s = gs(r.grup[no]); if (!s) return; const E = yeni[s] = yeni[s] || { dersler: r.dersler, eksik: r.eksik, ogr: {}, tarih: bugun() }; E.ogr[no] = v.slice(0, r.dersler.length); top++; }); } catch (e) { hata = `${f.name}: okunamadı (${e.message || e})`; } }
    M.enot = Object.assign({}, M.enot || {}, yeni); t.value = ''; SK.degisti = true; skCiz();
    if (top) bilgi(`${Object.keys(yeni).sort(sinifSira).join(', ')} · ${top} öğrencinin notu yüklendi; sınıf başarı durumu çizelgesine eklenecek. Kaydet'e basmayı unutmayın.`, 'yesil'); if (hata) uyar(hata);
  }
  async function skDevamDosya(ev) {   // e-Okul devamsızlık listesi (Veli Toplantısı ile aynı okuyucu)
    const t = ev.target, M = SK.M; if (!t.files || !t.files.length || !M) return; let top = 0, hata = '';
    for (const f of t.files) { try { const sat = /\.xlsx$/i.test(f.name) ? await C.xlsxSatirlar(f) : /\.(xls|html?|xml)$/i.test(f.name) ? await C.xlsSatirlar(f) : (await f.text()).split(/\r?\n/).map(x => x.split(x.includes('\t') ? '\t' : x.includes(';') ? ';' : ',').map(z => z.replace(/^"|"$/g, '')));
        const r = vtDevamOku(sat); if (r.n) { M.devam = Object.assign(M.devam || {}, r.R); top += r.n; } else hata = `${f.name}: ${r.hata}`; } catch (e) { hata = `${f.name}: okunamadı (${e.message || e})`; } }
    if (top) M.devamTarih = bugun();
    t.value = ''; SK.degisti = true; skCiz(); if (top) bilgi(`${top} öğrencinin devamsızlığı yüklendi; ŞÖK dosyasına eklenecek. Kaydet'e basmayı unutmayın.`, 'yesil'); if (hata) uyar(hata);
  }
  async function skDosya(sadeceDuyuru, sadeceFoto, tekSinif, don) {
    const M = SK.M, S = siniflar(), sec = new Set(M.siniflar || []), hedef = tekSinif ? S.filter(x => x === tekSinif) : sec.size ? S.filter(x => sec.has(x)) : S;
    if (!hedef.length) { uyar('Şube yok.'); return; }
    let F = {};
    if (!sadeceDuyuru && sadeceFoto !== 'gorus' && sadeceFoto !== 'basari') { bilgi('Fotoğraflar yükleniyor…'); try { await C.fotolariYukle(OGR.filter(o => hedef.includes(o.sinif)).map(o => String(o.no))); } catch (e) {} bilgi(''); F = (C.fotolar && C.fotolar()) || {}; }
    const NT = !sadeceDuyuru && (!sadeceFoto || sadeceFoto === 'basari') ? await skNotlarAl(hedef) : [];
    if (sadeceFoto === 'basari') { belgeGoster(belgeKabuk('Sınıf Başarı Durumu Çizelgeleri', skCss() + hedef.map(s => skBasariSayfa(M, s, OGR.filter(o => o.sinif === s).sort((a, b) => (+a.no) - (+b.no)), NT)).join('').replace('<section class="vt-s vt-yeni">', '<section class="vt-s">')), 'ŞÖK sınıf başarı durumu'); return; }
    if (sadeceFoto === 'gorus') { belgeGoster(belgeKabuk('Öğretmen Görüş Formları', skCss() + hedef.map(s => skGorusSayfalari(M, s, OGR.filter(o => o.sinif === s).sort((a, b) => (+a.no) - (+b.no)))).join('').replace('<section class="vt-s vt-yeni">', '<section class="vt-s">')), 'ŞÖK öğretmen görüş formları'); return; }
    if (sadeceFoto) { belgeGoster(belgeKabuk('Fotoğraflı Öğrenci Listeleri', skCss() + hedef.map((s, i) => skFotoSayfa(M, s, OGR.filter(o => o.sinif === s).sort((a, b) => (+a.no) - (+b.no)), F, i > 0)).join('')), 'ŞÖK fotoğraflı öğrenci listeleri'); return; }
    const G = String(M.gundem || SK_GUNDEM).split('\n').map(x => x.trim()).filter(Boolean), zaman = `${tGos(M.tarih)}${M.saat ? ' · ' + esc(M.saat) : ''}`, DON = String(M.donem || '').toLocaleUpperCase(tr), TOP = String(M.toplanti || '').toLocaleUpperCase(tr);
    const rehber = s => C.baslik((M.so || {})[s] || vtSO({ so: {} }, s) || '');
    if (sadeceDuyuru) {
      const satir = hedef.map(s => { const { liste: Ls } = vtDersler(s); return `<tr><td><b>${esc(s)}</b></td><td>${esc(rehber(s))}</td><td>${esc([...new Set(Ls.flatMap(([, O]) => O.map(o => C.baslik(o))))].join(', '))}</td></tr>`; }).join('');
      const g = `<section class="vt-s">${skBaslik()}<div class="vt-vs-b">${esc(M.yil)} EĞİTİM ÖĞRETİM YILI ${DON} ${TOP}<br><span>ŞUBE ÖĞRETMENLER KURULU TOPLANTISI</span></div>
        <p style="font-size:11pt;line-height:1.6">Şube öğretmenler kurulu toplantısı <b>${zaman}</b> tarihinde ${esc(String(M.yer || 'öğrencinin kendi sınıfında').replace(/^Öğrenci/, 'öğrenci'))} aşağıdaki gündemle yapılacaktır. Şubede derse giren öğretmenlerimizin katılması rica olunur.</p>
        <h3 class="vt-tut-h">GÜNDEM</h3><ol class="vt-tut-g">${G.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
        <table class="vt-t" style="margin-top:5mm"><tr><th style="width:16mm">Şube</th><th style="width:42mm">Sınıf rehber öğretmeni</th><th>Derse giren öğretmenler</th></tr>${satir}</table>
        <div class="vt-imza"><div></div><div>${esc(M.baskan || MUDUR)}<br><small>${esc(M.baskanUnvan || 'Okul Müdürü')}</small></div></div></section>`;
      belgeGoster(belgeKabuk('Şube Öğretmenler Kurulu Duyurusu', skCss() + g), 'ŞÖK duyurusu'); return; }
    let ilk = true;
    // tutanak tek sayfaya sığsın: boş yazı satırı sayısı gündemin uzunluğuna göre (gerçek yazdırma sayfasında içerik yüksekliği ~271 mm)
    const gSatir = G.reduce((t, x) => t + Math.max(1, Math.ceil(x.length / 92)), 0), bosS = Math.max(3, Math.min(9, Math.floor((128 - gSatir * 6) / 8))), kararS = bosS >= 6 ? 3 : (bosS >= 4 ? 2 : 1), gorS = bosS - kararS;
    const govde = hedef.map(s => { const L = OGR.filter(o => o.sinif === s).sort((a, b) => (+a.no) - (+b.no)), { liste: Ls } = vtDersler(s), so = rehber(s); let h = '';
      const rh = L.length > 42 ? 6.4 : Math.max(4.7, Math.min(6.4, 194 / Math.max(1, L.length)));   // değerlendirme çizelgesi 42 öğrenciye kadar tek sayfa
      h += `<section class="vt-s${ilk ? '' : ' vt-yeni'} vt-tut sk-tut">${skBaslikSinif(s)}<div class="vt-tut-b">${esc(M.yil)} EĞİTİM ÖĞRETİM YILI ${DON}<br>${esc(s)} ŞUBE ÖĞRETMENLER KURULU ${TOP} TUTANAĞI</div>
        <table class="vt-tut-k"><tr><th>Toplantı tarihi ve saati:</th><td>${zaman}</td></tr><tr><th>Toplantı yeri:</th><td>${esc(M.yer || '')}</td></tr><tr><th>Kurul başkanı:</th><td>${esc(M.baskan || '')}${M.baskanUnvan ? ' (' + esc(M.baskanUnvan) + ')' : ''}</td></tr><tr><th>Sınıf rehber öğretmeni:</th><td>${esc(so)}</td></tr><tr><th>Şube mevcudu:</th><td>${L.length} öğrenci</td></tr><tr><th>Derse giren öğretmen:</th><td>${new Set(Ls.flatMap(([, O]) => O)).size} öğretmen</td></tr></table>
        <h3 class="vt-tut-h">GÜNDEM</h3><ol class="vt-tut-g">${G.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
        <h3 class="vt-tut-h u">Gündem maddelerinin görüşülmesi:</h3><div class="vt-yazi">${'<i></i>'.repeat(bosS + 4)}</div></section>
        <section class="vt-s vt-yeni vt-tut sk-tut">${skBaslik()}<div class="vt-tut-b">${esc(M.yil)} EĞİTİM ÖĞRETİM YILI ${DON}<br>${esc(s)} ŞUBE ÖĞRETMENLER KURULU ${TOP} TUTANAĞI</div>
        <h3 class="vt-tut-h u">Alınan kararlar:</h3><div style="font-size:11pt;line-height:1.45;margin:0 0 2mm">Diğer öğretmenlerden topladığınız bilgiler dahilinde elde ettiğiniz sonuçları aşağıya yazınız. Bu öğrenciler hakkında alınacak önlemleri kararlar kısmında belirtiniz.</div><div class="vt-yazi">${'<i></i>'.repeat(21)}</div>
        <div class="vt-imza"><div>${esc(so || '……………………')}<br><small>Sınıf Rehber Öğretmeni</small></div><div>${esc(M.baskan || '……………………')}<br><small>Kurul Başkanı</small></div></div><div class="vt-tut-a">Katılan öğretmenlerin imzaları sonraki sayfadadır. Arka sayfayı kullanabilirsiniz.</div></section>`; ilk = false;
      h += `<section class="vt-s vt-yeni">${skBaslik()}<div class="vt-vs-b">${esc(M.yil)} ${DON} · ${esc(s)} ŞUBE ÖĞRETMENLER KURULU<br><span>KATILIM VE İMZA ÇİZELGESİ</span></div><div class="vt-vs-k"><span>Toplantı: <b>${zaman}</b></span><span>${esc(M.toplanti || '')}</span></div>
        <table class="vt-t vt-imz"><tr><th style="width:9mm">Sıra</th><th>Ders</th><th>Öğretmen</th><th style="width:22mm">Görevi</th><th style="width:36mm">İmza</th></tr>
        <tr><td class="c">1</td><td>—</td><td><b>${esc(M.baskan || '')}</b></td><td>Başkan</td><td></td></tr>${Ls.map(([d, O], i) => `<tr><td class="c">${i + 2}</td><td>${esc(d)}</td><td>${esc(O.map(o => C.baslik(o)).join(', '))}</td><td>${O.some(o => C.baslik(o) === so) ? 'Rehber öğrt.' : 'Üye'}</td><td></td></tr>`).join('')}
        ${Array.from({ length: 3 }, (_, i) => `<tr><td class="c">${Ls.length + 2 + i}</td><td></td><td></td><td></td><td></td></tr>`).join('')}</table><div class="vt-not">Kurula katılamayan öğretmenin adının yanına mazereti yazılır.</div></section>`;
      h += `<section class="vt-s vt-yeni">${skBaslik()}<div class="vt-vs-b">${esc(s)} ŞUBE ÖĞRETMENLER KURULU<br><span>ÖĞRENCİ DEĞERLENDİRME ÇİZELGESİ</span></div>
        <table class="vt-t sk-deg${rh < 6 ? ' sk-sik' : ''}" style="--rh:${rh.toFixed(2)}mm"><thead><tr><th style="width:8mm">#</th><th style="width:13mm">No</th><th>Adı soyadı</th><th style="width:38mm">Başarısı düşük dersler</th><th style="width:44mm">Davranış / gözlem</th><th style="width:15mm">Rehberliğe<br>yönlendir</th></tr></thead><tbody>${L.map((o, i) => `<tr><td class="c">${i + 1}</td><td class="c">${esc(o.no)}</td><td>${esc(C.baslik(o.ad))}</td><td></td><td></td><td class="c"><span class="sk-kutu"></span></td></tr>`).join('')}</tbody></table>
        <div class="vt-imza"><div></div><div>${esc(so || '……………………')}<br><small>Sınıf Rehber Öğretmeni</small></div></div></section>`;
      h += skBasariSayfa(M, s, L, NT);
      h += skGorusSayfalari(M, s, L);
      h += skFotoSayfa(M, s, L, F, true);
      h += skDevamSayfa(M, s, L);
      return h; }).join('');
    const kb = belgeKabuk('Şube Öğretmenler Kurulu Dosyası', '<meta name="pdf-bolum" content="1">' + skCss() + govde);   // PDF sayfa sayfa üretilir (donmaz)
    if (don) return kb;   // sırayla PDF: önizleme açılmaz, belge çağırana döner
    belgeGoster(kb, 'ŞÖK dosyası');
  }
  // Şubeleri tek tek, sırayla PDF yapar (aynı anda değil); her PDF bitince indirilir, bilgisayar boğulmaz
  async function skSirayla(dugme) {
    if (SK.calisiyor) { SK.dur = true; dugme.textContent = 'Duruyor…'; return; }
    const M = SK.M; if (!M.tarih) { uyar('Önce toplantı tarihini seçin.'); return; }
    const S = siniflar(), sec = new Set(M.siniflar || []), L = sec.size ? S.filter(x => sec.has(x)) : S; if (!L.length || !C.pdfUret || !C.raporBelgesi) return;
    SK.calisiyor = true; SK.dur = false; const eski = dugme.textContent; let n = 0;
    try { for (const s of L) {
      if (SK.dur) break; dugme.textContent = `${n + 1}/${L.length} · ${s} hazırlanıyor · durdurmak için dokunun`;
      const kb = await skDosya(false, false, s, true); if (!kb) continue;
      const belge = kb.rapor ? C.raporBelgesi(kb.govde, 'ŞÖK ' + s, false) : kb, blob = await C.pdfUret(belge, false, null, false);
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'ŞÖK ' + s + '.pdf'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); n++;
      await new Promise(ok => setTimeout(ok, 700)); }
      bilgi(`${n} PDF indirildi${SK.dur ? ' (durduruldu)' : ''}.`, 'yesil');
    } catch (e) { uyar('PDF hazırlanamadı: ' + C.hataYaz(e) + ` (${n} PDF indirildi)`); }
    finally { SK.calisiyor = false; SK.dur = false; dugme.textContent = eski; }
  }

  const skCss = () => { const v = vtCssAl(); return v + '<style>body>.ust,body>h1,.bant{display:none!important}.sk-tut .vt-imza{margin-top:7mm}.sk-tut .vt-tut-h{margin:4mm 0 1.5mm}.sk-tut .vt-yazi{min-height:0}.sk-deg td{height:var(--rh,6.4mm);font-size:9pt}.sk-deg.sk-sik td{padding:.3mm 2mm!important;font-size:8.6pt;line-height:1.1}.sk-deg.sk-sik .sk-kutu{width:3.2mm;height:3.2mm}.sk-deg thead{display:table-header-group}.sk-deg tr{break-inside:avoid}.sk-kutu{display:inline-block;width:4mm;height:4mm;border:.3mm solid #334155}.sk-deg tr.vt-uy td{background:#fde2e2!important;font-weight:700}</style>'; };
  async function skTik(ev) {
    const b = ev.target.closest('button'); if (!b) return false; const d = b.dataset, M = SK.M, k = d.skx;
    if (d.sktum) { await skSirayla(b); return true; }
    if (d.sktek) { if (!M.tarih) { uyar('Önce toplantı tarihini seçin.'); return true; } await skDosya(false, false, d.sktek); return true; }
    if (k === 'kaydet') { try { await yaz('sok:' + M.id, M); SK.L = [JSON.parse(JSON.stringify(M)), ...SK.L.filter(x => x.id !== M.id)].sort((a, b) => String(b.tarih).localeCompare(String(a.tarih))); SK.degisti = false; skCiz(); bilgi('Kaydedildi.', 'yesil'); } catch (e) { bilgi('Kaydedilemedi: ' + C.hataYaz(e), 'kirmizi'); } return true; }
    if (k === 'yeni') { if (SK.degisti && !await onayla('Kaydedilmemiş değişiklikler silinsin mi?')) return true; SK.M = skBos(); SK.degisti = false; skCiz(); return true; }
    if (k === 'sil') { if (!await onayla('Bu toplantı kaydı silinsin mi?')) return true; const { error } = await C.sb.from('umal_idari').delete().eq('anahtar', 'sok:' + M.id); if (error) { uyar('Silinemedi: ' + C.hataYaz(error)); return true; } SK.L = SK.L.filter(x => x.id !== M.id); SK.M = SK.L[0] ? JSON.parse(JSON.stringify(SK.L[0])) : skBos(); SK.degisti = false; skCiz(); return true; }
    if (k === 'dosya' || k === 'duyuru') { if (!M.tarih) { uyar('Önce toplantı tarihini seçin.'); return true; } await skDosya(k === 'duyuru'); return true; }
    if (k === 'foto') { await skDosya(false, true); return true; }
    if (k === 'gorus') { await skDosya(false, 'gorus'); return true; }
    if (k === 'basari') { await skDosya(false, 'basari'); return true; }
    if (k === 'devamsil') { if (!await onayla('Yüklenen devamsızlık listesi temizlensin mi?')) return true; M.devam = {}; M.devamTarih = ''; SK.degisti = true; skCiz(); return true; }
    if (k === 'notsil') { if (!await onayla('Yüklenen e-Okul not çizelgeleri temizlensin mi?')) return true; M.enot = {}; SK.degisti = true; skCiz(); return true; }
    if (d.skac) { if (SK.degisti && !await onayla('Kaydedilmemiş değişiklikler silinsin mi?')) return true; SK.M = JSON.parse(JSON.stringify(SK.L.find(x => x.id === d.skac))); SK.degisti = false; skCiz(); return true; }
    if (d.skdonem) { M.donem = d.skdonem; SK.degisti = true; skCiz(); return true; }
    if (d.sktop) { M.toplanti = d.sktop; SK.degisti = true; skCiz(); return true; }
    if (d.sksinif != null) { const v = d.sksinif; if (!v) M.siniflar = []; else { const S_ = new Set(M.siniflar || []); if (S_.has(v)) S_.delete(v); else S_.add(v); M.siniflar = [...S_].sort(sinifSira); } SK.degisti = true; skCiz(); return true; }
    return false;
  }
  function skGirdi(ev) { const t = ev.target, d = t.dataset, M = SK.M; if (!M) return; if (d.sk) { M[d.sk] = t.value; SK.degisti = true; } if (d.skso) { M.so = M.so || {}; M.so[d.skso] = t.value; SK.degisti = true; } }

  // ================================================================ 8) ZÜMRE TUTANAKLARI (26 Kasım 2026)
  // Üç toplantı: Eylül (yıl başı), Şubat (2. dönem başı), Haziran (yıl sonu). Zümreler ders programındaki öğretmenlerin branşından gelir.
  // MEB'in zümre yazısı (PDF / Word / metin) yüklenince gündem maddeleri yazıdan çıkarılır, onaylanınca o dönemin bütün zümrelerine uygulanır.
  // Veri: umal_idari 'zumre:<yıl>:<dönem>' → { yazi:{ad, metin, tarih}, gundem, Z:{ zümre: {tarih, saat, yer, baskan, yok:[], ek:[], gundem?, gorusme, karar} } }
  const ZM_DONEM = [['eylul', 'Eylül toplantısı', 'Eğitim-öğretim yılı başı', 'EYLÜL'], ['subat', 'Şubat toplantısı', '2. dönem başı', 'ŞUBAT'], ['haziran', 'Haziran toplantısı', 'Yıl sonu', 'HAZİRAN']];
  const ZM_GUNDEM = {
    eylul: 'Açılış ve yoklama\nBir önceki öğretim yılı sonunda yapılan zümre toplantısında alınan kararların değerlendirilmesi\nÖğretim programlarının incelenmesi, yıllık planların hazırlanması\nÖlçme ve değerlendirme: ortak sınavlar, sınav sayısı ve tarihleri\nDers araç-gereçleri, kaynaklar ve laboratuvar kullanımı\nBaşarıyı artırmaya yönelik önlemler ve öğretmenler arası iş birliği\nDilek ve temenniler, kapanış',
    subat: 'Açılış ve yoklama\nEylül ayı zümre toplantısında alınan kararların değerlendirilmesi\nBirinci dönem öğrenci başarısının ve ortak sınav sonuçlarının değerlendirilmesi\nÖğretim programlarının uygulanmasında karşılaşılan sorunlar ve çözüm önerileri\nİkinci dönem ölçme ve değerlendirme uygulamaları, ortak sınav tarihleri\nBaşarıyı artırmaya yönelik önlemler, destekleme ve yetiştirme çalışmaları\nDilek ve temenniler, kapanış',
    haziran: 'Açılış ve yoklama\nŞubat ayı zümre toplantısında alınan kararların değerlendirilmesi\nÖğretim yılı boyunca öğrenci başarısının ve ortak sınav sonuçlarının değerlendirilmesi\nÖğretim programlarının uygulanmasının değerlendirilmesi\nGelecek öğretim yılı için ders kitapları, kaynaklar ve araç-gereç ihtiyacı\nGelecek öğretim yılı için öneriler\nDilek ve temenniler, kapanış' };
  const ZM = { yil: egitimYili(), don: 'eylul', V: {}, z: '', degisti: false, oneri: null };
  const zmBos = () => ({ yazi: null, gundem: '', Z: {} });
  const zmDonemGundem = (V, dn) => (V && V.gundem) || ZM_GUNDEM[dn];
  // dersi zümre adına çevirir: seçmeli ön eki atılır, din dersleri Din Kültürü, sanat dersleri Görsel Sanatlar zümresine
  const zmBrans = d => { let x = String(d || '').split('/')[0].replace(/\s*\([^)]*\)\s*$/, '').trim().replace(/^(seçmeli|s\s*\.)\s*/i, '').trim(); const k = dersAn(x);
    if (/din kült|peygamber|kuran|kur'an|temel dini|adab|siyer|hadis|akaid|fıkıh/.test(k)) return 'Din Kültürü ve Ahlak Bilgisi';
    if (/görsel sanat|sanat eğitimi|resim/.test(k)) return 'Görsel Sanatlar'; if (/müzik/.test(k)) return 'Müzik'; if (/beden eğitimi|spor/.test(k)) return 'Beden Eğitimi ve Spor';
    if (/ingilizce|yabancı dil/.test(k)) return 'İngilizce'; if (/türk dili|edebiyat|dil ve anlatım/.test(k)) return 'Türk Dili ve Edebiyatı'; if (/coğrafya/.test(k)) return 'Coğrafya'; if (/tarih|inkılap/.test(k)) return 'Tarih';
    if (/matematik/.test(k)) return 'Matematik'; if (/bilişim|bilgisayar/.test(k)) return 'Bilişim Teknolojileri'; if (/felsefe|mantık|psikoloji|sosyoloji/.test(k)) return 'Felsefe';
    return x; };
  function zmZumreler() {   // branş → öğretmenler (ders programından; her öğretmen en çok girdiği dersin zümresinde)
    const T = new Map();
    for (const H of Object.values((PRG && PRG.siniflar) || {})) for (const h of Object.values(H || {})) { if (!h.ders || /rehberlik|hedef temelli|htde|sosyal etkinlik/i.test(h.ders)) continue; const z = zmBrans(h.ders);
      for (const ad of (h.ogretmen || [])) { const x = T.get(ad) || {}; x[z] = (x[z] || 0) + 1; T.set(ad, x); } }
    const M = new Map();
    for (const [ad, x] of T) { const z = Object.entries(x).sort((a, b) => b[1] - a[1])[0][0]; if (!M.has(z)) M.set(z, { ad: z, O: [] }); M.get(z).O.push(ad); }
    for (const z of M.values()) z.O.sort((a, b) => a.localeCompare(b, tr));
    return [...M.values()].sort((a, b) => a.ad.localeCompare(b.ad, tr));
  }
  const zmKayit = (V, z) => (V.Z = V.Z || {}, V.Z[z] = V.Z[z] || { tarih: '', saat: '', yer: 'Öğretmenler odası', baskan: '', yok: [], ek: [], gorusme: '', karar: '' });
  const zmDurum = x => !x ? '' : (x.tarih && String(x.karar || '').trim() ? 'hazir' : 'taslak');
  async function zumre() {
    kok.innerHTML = '<div class="soluk">Yükleniyor…</div>';
    try { for (const [k] of ZM_DONEM) ZM.V[k] = (await oku(`zumre:${ZM.yil}:${k}`)) || zmBos(); } catch (e) { kok.innerHTML = bas('Zümre Tutanakları') + `<div class="kart">${kurulumHata(e)}</div>`; return; }
    const m = new Date().getMonth(); ZM.don = m >= 1 && m <= 4 ? 'subat' : m >= 5 && m <= 7 ? 'haziran' : 'eylul';
    const L = zmZumreler(); ZM.z = ZM.z || (L[0] ? L[0].ad : ''); ZM.degisti = false; ZM.oneri = null; zmCiz();
  }
  function zmCiz() {
    const V = ZM.V[ZM.don], L = zmZumreler(), Z = L.find(x => x.ad === ZM.z), x = Z ? (V.Z || {})[Z.ad] : null, d = ZM_DONEM.find(q => q[0] === ZM.don);
    const sayi = k => { const W = ZM.V[k] || {}; return L.filter(z => zmDurum((W.Z || {})[z.ad]) === 'hazir').length; };
    const et = s => s === 'hazir' ? '<small style="font-size:11px;padding:2px 8px;border-radius:99px;background:rgba(34,197,94,.15);color:#4ade80">Hazır</small>' : s === 'taslak' ? '<small style="font-size:11px;padding:2px 8px;border-radius:99px;background:rgba(255,212,59,.13);color:#ffd43b">Taslak</small>' : '<small class="soluk">—</small>';
    const y = V.yazi, g = (x && x.gundem) || zmDonemGundem(V, ZM.don);
    const kat = Z ? [...Z.O, ...((x && x.ek) || [])] : [], yok = new Set((x && x.yok) || []);
    const alan = (k, ad, ek = '') => `<label>${ad}<input data-zm="${k}" value="${esc((x || {})[k] || '')}" ${ek}></label>`;
    kok.innerHTML = bas('Zümre Tutanakları', `${esc(ZM.yil)} · Zümre öğretmenler kurulu toplantı tutanakları`, '<button class="ikincil" data-zmx="sinifata">Zümreye sınıf ata</button><button class="ikincil" data-zmx="bos">Boş yazdır</button><button class="ikincil" data-zmx="kaydet">Kaydet</button><button class="birincil" data-zmx="yazdir">Yazdır</button>') +
      `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:4px 0 12px">${ZM_DONEM.map(([k, ad, alt]) => `<button data-zmdon="${k}" class="kart" style="text-align:left;margin:0;cursor:pointer;${ZM.don === k ? 'border-color:#ffd43b;background:rgba(255,212,59,.08)' : ''}"><b style="display:block;font-size:15px;${ZM.don === k ? 'color:#ffe580' : ''}">${ad}</b><span class="soluk kucuk">${alt} · ${sayi(k)} / ${L.length} zümre hazır${(ZM.V[k] || {}).yazi ? ' · MEB yazısı yüklü' : ''}</span></button>`).join('')}</div>
      <div class="kart"><span class="id-et" style="margin-top:0">MEB resmî yazısı · ${d[1]}</span>
        ${y ? `<div style="margin:4px 0 8px"><b>${esc(y.ad)}</b> <span class="soluk kucuk">· ${esc(tGos(y.tarih))} yüklendi · gündem bu yazıdan alındı</span></div>` : '<div class="soluk kucuk" style="margin:4px 0 8px">Henüz yazı yüklenmedi; gündem için okulun hazır maddeleri kullanılıyor. MEB yazısı yayımlanınca buraya yükleyin (PDF, Word ya da metin); gündem maddeleri yazıdan çıkarılır, onayınızla bu dönemin bütün zümrelerine uygulanır.</div>'}
        <div class="dugmeler" style="justify-content:flex-start;margin:0"><label class="ikincil" style="cursor:pointer">${y ? 'Yeni yazı yükle' : 'Yazıyı yükle'}<input type="file" data-zmdosya="1" accept=".pdf,.docx,.txt" style="display:none"></label><button class="ikincil" data-zmx="yapistir">Yazının metnini yapıştır</button>${y ? '<button class="bag" data-zmx="yazisil">Yazıyı kaldır, hazır gündeme dön</button>' : ''}</div>
        ${ZM.oneri ? `<div style="margin-top:10px;border:1px solid #ffd43b;border-radius:10px;padding:10px"><b style="color:#ffe580">Yazıdan çıkarılan gündem (${ZM.oneri.G.length} madde)</b><span class="soluk kucuk"> · kontrol edin, gerekirse düzeltin</span>
          <textarea data-zmoneri="1" rows="${Math.min(16, ZM.oneri.G.length + 2)}" style="width:100%;margin-top:6px">${esc(ZM.oneri.G.join('\n'))}</textarea>
          <div class="dugmeler dg-1" style="justify-content:flex-start;margin:6px 0 0"><button class="birincil" data-zmx="uygula">Bu dönemin bütün zümrelerine uygula</button><button class="bag" data-zmx="vazgec">Vazgeç</button></div></div>` : ''}
        <div id="idBilgi" class="id-bilgi"></div></div>
      ${L.length ? `<div style="display:grid;grid-template-columns:280px 1fr;gap:14px;align-items:start">
        <div class="kart" style="margin:0"><span class="id-et" style="margin-top:0">Zümreler (ders programından)</span>${L.map(z => `<button data-zmz="${esc(z.ad)}" style="display:flex;width:100%;justify-content:space-between;align-items:center;gap:6px;padding:8px 10px;border-radius:9px;margin-top:3px;text-align:left;color:inherit;font:inherit;cursor:pointer;${z.ad === ZM.z ? 'background:#1b2f50;border:1px solid rgba(34,232,255,.4)' : 'background:transparent;border:1px solid transparent'}"><span>${esc(z.ad)} <span class="soluk kucuk">${z.O.length}</span></span>${et(zmDurum((V.Z || {})[z.ad]))}</button>`).join('')}
          <button class="ikincil" data-zmx="hepsi" style="width:100%;margin-top:10px">Bütün zümreler · tek PDF</button></div>
        <div class="kart" style="margin:0">${Z ? `<b style="font-size:16px">${esc(Z.ad)} zümresi · ${d[1]}</b>
          <div class="id-form" style="margin-top:8px"><label>Toplantı tarihi<input type="date" data-zm="tarih" value="${esc((x || {}).tarih || '')}"></label>${alan('saat', 'Saat', 'placeholder="ör. 10:00"')}${alan('yer', 'Yer', 'placeholder="Öğretmenler odası"')}
            <label>Zümre başkanı<select data-zm="baskan"><option value="">Seçin</option>${kat.map(a => `<option ${((x || {}).baskan || '') === a ? 'selected' : ''}>${esc(C.baslik(a))}</option>`).join('')}</select></label></div>
          <span class="id-et">Öğretmenler · katılmayana tıklayın</span><div class="cipler">${kat.map(a => `<button class="cip ${yok.has(a) ? '' : 'secili'}" data-zmogr="${esc(a)}">${yok.has(a) ? '' : '✓ '}${esc(C.baslik(a))}${yok.has(a) ? ' · katılmadı' : ''}</button>`).join('')}<button class="cip" data-zmx="ogrekle">+ öğretmen ekle</button></div>
          <label class="genis" style="display:block;margin-top:10px">Gündem${x && x.gundem ? ' <span class="soluk kucuk">· bu zümreye özel</span> <button class="bag" data-zmx="gundemdon">dönemin gündemine dön</button>' : ` <span class="soluk kucuk">· ${y ? 'MEB yazısından' : 'hazır gündem'}, düzenlenebilir</span>`}<textarea rows="${Math.min(14, g.split('\n').length + 1)}" data-zm="gundem" style="width:100%">${esc(g)}</textarea></label>
          <label class="genis" style="display:block;margin-top:8px">Gündem maddelerinin görüşülmesi<textarea rows="6" data-zm="gorusme" style="width:100%" placeholder="Boş bırakılırsa çıktıda elle yazılacak satırlar gelir">${esc((x || {}).gorusme || '')}</textarea></label>
          <label class="genis" style="display:block;margin-top:8px">Alınan kararlar<textarea rows="5" data-zm="karar" style="width:100%" placeholder="Boş bırakılırsa çıktıda elle yazılacak satırlar gelir">${esc((x || {}).karar || '')}</textarea></label>` : '<div class="soluk">Soldan bir zümre seçin.</div>'}</div></div>`
      : '<div class="kart soluk">Ders programında öğretmen bulunamadı.</div>'}`;
  }
  function zmGundemCikar(metin) {   // yazıdaki numaralı gündem maddeleri
    const satir = String(metin || '').split(/\n/).map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
    let bas_ = satir.findIndex(s => /^g[üu]ndem\b|g[üu]ndem maddeleri|görüşülecek (konular|hususlar)|gündemi?:?$/i.test(s)); const no = /^(\d{1,2})\s*[.)\-–]\s*(.*)$/;
    const tara = i0 => { const G = []; let bek = 1; for (let i = i0; i < satir.length; i++) { const m = no.exec(satir[i]);
        if (m && +m[1] === bek) { G.push(m[2]); bek++; continue; }
        if (m && +m[1] === 1 && G.length) break;
        if (G.length) { if (/^(ek|ekler|dağıtım|gereğini|bilgilerinizi|arz|rica)\b|^\S+\s+\S+\s*$/i.test(satir[i]) && satir[i].length < 40) break; G[G.length - 1] += ' ' + satir[i]; } }
      return G.map(s => s.replace(/\s+/g, ' ').replace(/[,;]\s*$/, '').trim()).filter(Boolean); };
    let G = bas_ >= 0 ? tara(bas_ + 1) : [];
    if (G.length < 2) { let en = []; satir.forEach((s, i) => { const m = no.exec(s); if (m && +m[1] === 1) { const T = tara(i); if (T.length > en.length) en = T; } }); G = en; }
    return G.map(s => s.length > 400 ? s.slice(0, 400) + '…' : s);
  }
  async function zmYaziIsle(ad, metin) {
    const G = zmGundemCikar(metin);
    ZM.oneri = { ad, metin: String(metin).slice(0, 60000), G: G.length ? G : ['(Yazıda numaralı gündem maddesi bulunamadı; maddeleri buraya her satıra bir madde olacak şekilde yazın)'] };
    zmCiz(); bilgi(G.length ? `${G.length} gündem maddesi bulundu. Kontrol edip "uygula"ya basın.` : 'Numaralı madde bulunamadı; maddeleri elle yazın.', G.length ? 'yesil' : 'kirmizi');
  }
  async function zmDosya(ev) {
    const t = ev.target; if (!t.dataset || !t.dataset.zmdosya || !t.files.length) return; const f = t.files[0]; t.value = '';
    try { const R = await dosyaSatirlar(f); await zmYaziIsle(f.name, R.map(r => r.join(' ')).join('\n')); } catch (e) { uyar(`${f.name}: ${e.message || e}. Yazının metnini kopyalayıp "Yazının metnini yapıştır" ile girebilirsiniz.`); }
  }
  async function zmKaydet() { await yaz(`zumre:${ZM.yil}:${ZM.don}`, ZM.V[ZM.don]); ZM.degisti = false; }
  function zmBelge(zler, bos) {
    const V = ZM.V[ZM.don], d = ZM_DONEM.find(q => q[0] === ZM.don), L = zmZumreler();
    const satirlar = n => `<div class="sat">${'<i></i>'.repeat(n)}</div>`;
    const metin = s => esc(s).split('\n').map(l => l.trim()).filter(Boolean).map(l => `<p>${l}</p>`).join('');
    const tek = zad => { const Z = L.find(q => q.ad === zad) || { ad: zad, O: [] }, x = bos ? {} : ((V.Z || {})[zad] || {}), yok = new Set(x.yok || []);
      const O = [...Z.O, ...(x.ek || [])], G = String(x.gundem || zmDonemGundem(V, ZM.don)).split('\n').map(s => s.trim()).filter(Boolean);
      const zaman = x.tarih ? `${tGos(x.tarih)} ${gunAd(x.tarih)}${x.saat ? ' · saat ' + esc(x.saat) : ''}` : '……/……/20……  ·  saat ……:……';
      const gS = Math.max(4, 12 - G.length), kS = Math.max(4, 9 - Math.floor(G.length / 2));
      return `<section class="sy"><div class="ust" style="position:relative"><img class="lg" src="${LOGO()}" alt="">T.C.<br>ÜMRANİYE KAYMAKAMLIĞI<br>ÜMRANİYE MERKEZ ANADOLU LİSESİ MÜDÜRLÜĞÜ</div>
        <h1>${esc(ZM.yil)} EĞİTİM ÖĞRETİM YILI ${d[3]} AYI<br>${esc(BUYUK(Z.ad))} ZÜMRE ÖĞRETMENLER KURULU TOPLANTI TUTANAĞI</h1>
        <table class="k"><tr><th>Toplantı tarihi ve saati</th><td>${zaman}</td></tr><tr><th>Toplantı yeri</th><td>${esc(x.yer || '')}</td></tr><tr><th>Zümre başkanı</th><td>${esc(x.baskan || '')}</td></tr>
        <tr><th>Katılan öğretmenler</th><td>${bos ? '' : esc(O.filter(a => !yok.has(a)).map(a => C.baslik(a)).join(', '))}</td></tr>${!bos && yok.size ? `<tr><th>Katılmayan öğretmenler</th><td>${esc([...yok].map(a => C.baslik(a)).join(', '))}</td></tr>` : ''}</table>
        <h2>GÜNDEM</h2><ol>${G.map(s => `<li>${esc(s)}</li>`).join('')}</ol>${''/* 29 Kasım 2026: çıktıda yalnız gündem maddeleri; görüşülmesi ve alınan kararlar yazdırılmaz (panelde girilenler saklı kalır) */}
        <div class="son"><h2>KATILAN ÖĞRETMENLER</h2><table class="i"><thead><tr><th style="width:10mm">Sıra</th><th>Adı soyadı</th><th style="width:38mm">Branşı</th><th style="width:32mm">Görevi</th><th style="width:38mm">İmza</th></tr></thead><tbody>
        ${(bos ? Array.from({ length: Math.max(6, Z.O.length) }, () => '') : O.filter(a => !yok.has(a))).map((a, i) => `<tr><td class="c">${i + 1}</td><td>${esc(a ? C.baslik(a) : '')}</td><td>${a ? esc(Z.ad) : ''}</td><td>${a && C.baslik(a) === x.baskan ? 'Zümre Başkanı' : (a ? 'Üye' : '')}</td><td></td></tr>`).join('')}</tbody></table>
        <div class="alt"><div>${esc(x.baskan || '……………………………')}<br>Zümre Başkanı</div><div>UYGUNDUR<br>…./…./20…<br><br>${esc(MUDUR)}<br>Okul Müdürü</div></div></div></section>`; };
    return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Zümre Öğretmenler Kurulu Toplantı Tutanağı</title><style>
@page{size:A4 portrait;margin:14mm 16mm}*{box-sizing:border-box}body{font-family:"Times New Roman",Times,serif;font-size:11.5pt;color:#000;margin:0;padding:14mm 16mm}@media print{body{padding:0}}
.sy{page-break-after:always}.sy:last-child{page-break-after:auto}.ust{text-align:center;font-weight:bold;line-height:1.35}.lg{position:absolute;left:0;top:50%;transform:translateY(-50%);height:21mm}h1{text-align:center;font-size:12pt;margin:5mm 0 4mm;line-height:1.4}
h2{font-size:11.5pt;margin:5mm 0 2mm}ol{margin:0;padding-left:7mm}li{margin:.8mm 0;line-height:1.35}p{margin:1mm 0;line-height:1.45;text-align:justify}
table{border-collapse:collapse;width:100%}td,th{border:1px solid #000;padding:1.4mm 2mm;text-align:left;vertical-align:middle;font-weight:normal}table.k th{width:48mm;font-weight:bold}table.i th{font-weight:bold;text-align:center}table.i td{height:7mm}table.i thead{display:table-header-group}h2{break-after:avoid}.c{text-align:center}
table.i tr,li,p{break-inside:avoid}.sat i{display:block;height:7.5mm;border-bottom:.3mm solid #000}.alt{display:flex;justify-content:space-between;margin-top:10mm;text-align:center;break-inside:avoid}.alt div{min-width:60mm}
</style></head><body>${zler.map(tek).join('')}</body></html>`;
  }
  const BUYUK = s => String(s || '').toLocaleUpperCase(tr);
  // ---- Zümre kapı kartları (29 Kasım 2026): derse özel çizim arka planda (antet gibi), önde büyük derslik ve zümre adı. A4 dikey.
  const ZK = {
    'Coğrafya': { r: ['#0b4f6c', '#1a8fb0', '#7fd3c8'], v: () => {
      let g = '';
      g += `<g transform="translate(0 110)">`;
      // kontur çizgileri (topografya)
      for (let i = 0; i < 9; i++) g += `<path d="M-20 ${300 + i * 14} C 120 ${250 + i * 16}, 240 ${330 + i * 10}, 380 ${280 + i * 14} S 560 ${250 + i * 12}, 640 ${290 + i * 14}" fill="none" stroke="#ffffff" stroke-opacity="${0.10 + i * 0.015}" stroke-width="2"/>`;
      // dağlar
      g += `<path d="M0 420 L0 330 L90 240 L140 285 L215 175 L300 300 L340 262 L420 330 L470 290 L600 360 L600 420Z" fill="#0d3b4f"/>
        <path d="M215 175 L248 222 L232 216 L222 232 L204 214 L190 222Z" fill="#e8f6f5"/><path d="M90 240 L112 262 L98 258 L88 270 L78 255Z" fill="#e8f6f5"/>
        <path d="M0 420 L0 372 L120 312 L210 352 L330 300 L460 356 L600 318 L600 420Z" fill="#0a2e3e"/>`;
      // dünya
      g += `<g transform="translate(420 150)"><circle r="104" fill="#0e6f8f"/><circle r="104" fill="url(#zkKure)"/>
        <path d="M-62 -66c18 6 30 -6 46 2s8 26 26 30 30 -10 40 4-6 30 -26 34-20 22-42 14-14-30-34-34-28 -6-30 -24 8-32 20-26z" fill="#7fd3a4"/>
        <path d="M8 34c16-6 34 4 44 18s-4 34-22 38-34-8-36-24 2-26 14-32z" fill="#7fd3a4"/><path d="M-92 18c10-4 22 4 24 14s-8 20-18 18-14-26-6-32z" fill="#7fd3a4"/>
        <g fill="none" stroke="#ffffff" stroke-opacity=".55" stroke-width="1.6"><ellipse rx="104" ry="36"/><ellipse rx="104" ry="72"/><line x1="-104" x2="104"/><ellipse rx="40" ry="104"/><ellipse rx="78" ry="104"/><line y1="-104" y2="104"/></g>
        <circle r="104" fill="none" stroke="#ffffff" stroke-width="3"/></g>`;
      // yörünge halkası + uydu noktası
      g += `<ellipse cx="420" cy="150" rx="150" ry="40" fill="none" stroke="#ffd166" stroke-width="2.4" stroke-dasharray="3 9" transform="rotate(-18 420 150)"/>`;
      // pusula gülü
      g += `<g transform="translate(120 120)"><circle r="62" fill="#ffffff" fill-opacity=".12" stroke="#ffffff" stroke-opacity=".6" stroke-width="2"/><circle r="48" fill="none" stroke="#ffffff" stroke-opacity=".35"/>
        <path d="M0 -58 L10 -10 L0 0 L-10 -10Z" fill="#ffd166"/><path d="M0 58 L10 10 L0 0 L-10 10Z" fill="#ffffff"/><path d="M58 0 L10 10 L0 0 L10 -10Z" fill="#ffffff"/><path d="M-58 0 L-10 10 L0 0 L-10 -10Z" fill="#ffffff"/>
        <path d="M0 -58 L0 0 L10 -10Z" fill="#f4a93a"/><circle r="5" fill="#0b4f6c"/>
        <text y="-68" text-anchor="middle" font-size="18" font-weight="700" fill="#ffffff" font-family="Arial">K</text></g>`;
      // harita iğnesi
      g += `<g transform="translate(300 118)"><path d="M0 46 C -6 30 -26 14 -26 -4 a26 26 0 0 1 52 0 c0 18 -20 34 -26 50z" fill="#ff6b5b"/><circle cy="-4" r="10" fill="#ffffff"/></g>`;
      g += `<rect x="0" y="418" width="600" height="80" fill="#0a2e3e"/></g>`;
      g += `<g fill="#ffffff" fill-opacity=".22"><ellipse cx="110" cy="58" rx="62" ry="18"/><ellipse cx="150" cy="44" rx="38" ry="20"/><ellipse cx="470" cy="40" rx="70" ry="16"/><ellipse cx="440" cy="30" rx="34" ry="16"/></g>`;
      return g; } },
    'Matematik': { r: ['#2a1b6e', '#5b3fd1', '#a08cff'], v: () => {
      let g = '';
      // ızgara
      for (let x = 0; x <= 600; x += 30) g += `<line x1="${x}" y1="0" x2="${x}" y2="580" stroke="#ffffff" stroke-opacity=".08"/>`;
      for (let y = 0; y <= 580; y += 30) g += `<line x1="0" y1="${y}" x2="600" y2="${y}" stroke="#ffffff" stroke-opacity=".08"/>`;
      g += `<g transform="translate(0 80)">`;
      // eksenler ve sinüs + parabol
      g += `<line x1="40" y1="300" x2="580" y2="300" stroke="#ffffff" stroke-opacity=".55" stroke-width="2"/><line x1="90" y1="400" x2="90" y2="40" stroke="#ffffff" stroke-opacity=".55" stroke-width="2"/>`;
      let p = 'M40 300'; for (let x = 40; x <= 580; x += 6) p += ` L${x} ${(300 - 60 * Math.sin((x - 90) / 45)).toFixed(1)}`; g += `<path d="${p}" fill="none" stroke="#ffd166" stroke-width="4" stroke-linecap="round"/>`;
      let q = ''; for (let x = 150; x <= 470; x += 5) { const y = 400 - ((x - 310) ** 2) / 95; q += (q ? ' L' : 'M') + x + ' ' + y.toFixed(1); } g += `<path d="${q}" fill="none" stroke="#7af0d0" stroke-width="3.5" stroke-dasharray="2 8" stroke-linecap="round"/>`;
      // üçgen + çember (geometri)
      g += `<g transform="translate(430 120)"><circle r="78" fill="#ffffff" fill-opacity=".08" stroke="#ffffff" stroke-width="2.5"/><path d="M0 -78 L67.5 39 L-67.5 39Z" fill="#a08cff" fill-opacity=".35" stroke="#ffffff" stroke-width="3" stroke-linejoin="round"/><circle r="4" fill="#ffd166"/><path d="M-67.5 39 L0 -78" stroke="#ffd166" stroke-width="3"/></g>`;
      // pergel
      g += `<g transform="translate(170 70) rotate(18)" stroke="#ffffff" stroke-width="6" stroke-linecap="round"><line x1="0" y1="0" x2="-34" y2="150"/><line x1="0" y1="0" x2="40" y2="146"/><circle r="10" fill="#ffd166" stroke="none"/><line x1="-14" y1="70" x2="18" y2="70" stroke-width="4"/></g>`;
      // semboller
      const S = [['π', 300, 110, 74], ['∑', 520, 300, 54], ['√', 60, 150, 50], ['∞', 300, 380, 46], ['x²', 230, 210, 40]];
      for (const [t, x, y, f] of S) g += `<text x="${x}" y="${y}" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-weight="700" font-size="${f}" fill="#ffffff" fill-opacity=".85">${t}</text>`;
      return g + '</g>'; } },
    'Kimya': { r: ['#08463a', '#11906f', '#7ef0b8'], v: () => {
      let g = '';
      // altıgen desen (benzen)
      const hex = (cx, cy, r, op) => { let d = ''; for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i + Math.PI / 6; d += (i ? 'L' : 'M') + (cx + r * Math.cos(a)).toFixed(1) + ' ' + (cy + r * Math.sin(a)).toFixed(1); } return `<path d="${d}Z" fill="none" stroke="#ffffff" stroke-opacity="${op}" stroke-width="2"/>`; };
      for (let i = 0; i < 7; i++) for (let j = 0; j < 8; j++) g += hex(40 + i * 92 + (j % 2) * 46, 40 + j * 80, 46, .07);
      g += `<g transform="translate(0 80)">`;
      g += `<g>${hex(470, 110, 60, .9)}<circle cx="470" cy="110" r="32" fill="none" stroke="#ffd166" stroke-width="3"/></g>`;
      // erlenmeyer
      g += `<g transform="translate(150 120)"><path d="M-22 0 L-22 70 L-92 210 Q-100 228 -80 228 L80 228 Q100 228 92 210 L22 70 L22 0Z" fill="#ffffff" fill-opacity=".15" stroke="#ffffff" stroke-width="4" stroke-linejoin="round"/>
        <path d="M-58 140 L58 140 L88 206 Q94 220 80 220 L-80 220 Q-94 220 -88 206Z" fill="#ffd166"/><path d="M-58 140 L58 140 L66 158 L-66 158Z" fill="#ffe7a3"/>
        <rect x="-30" y="-12" width="60" height="14" rx="4" fill="#ffffff"/><circle cx="-20" cy="185" r="8" fill="#ffffff" fill-opacity=".7"/><circle cx="18" cy="170" r="5" fill="#ffffff" fill-opacity=".7"/><circle cx="8" cy="110" r="6" fill="#ffffff" fill-opacity=".5"/><circle cx="-4" cy="72" r="4" fill="#ffffff" fill-opacity=".5"/></g>`;
      // tüp
      g += `<g transform="translate(300 180) rotate(-12)"><rect x="-18" y="0" width="36" height="170" rx="18" fill="#ffffff" fill-opacity=".15" stroke="#ffffff" stroke-width="4"/><path d="M-14 90 L14 90 L14 152 A14 14 0 0 1 -14 152Z" fill="#ff7aa8"/><rect x="-24" y="-8" width="48" height="12" rx="4" fill="#ffffff"/></g>`;
      // molekül
      const at = [[430, 270, 26, '#ff7aa8'], [510, 230, 18, '#ffffff'], [520, 320, 18, '#ffffff'], [380, 340, 18, '#ffffff'], [360, 220, 16, '#ffd166']];
      for (let i = 1; i < at.length; i++) g += `<line x1="${at[0][0]}" y1="${at[0][1]}" x2="${at[i][0]}" y2="${at[i][1]}" stroke="#ffffff" stroke-width="6" stroke-linecap="round"/>`;
      for (const [x, y, r, c] of at) g += `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x - r / 3}" cy="${y - r / 3}" r="${r / 3}" fill="#ffffff" fill-opacity=".45"/>`;
      g += `<text x="540" y="400" text-anchor="end" font-family="Arial" font-weight="700" font-size="34" fill="#ffffff" fill-opacity=".85">H₂O · NaCl · CO₂</text>`;
      return g + '</g>'; } },
  };
  const ZKW = '#ffffff';
  const zkYild = (n, renk, seed) => { let r = seed || 3, g = ''; const R = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) g += `<circle cx="${(R() * 600).toFixed(0)}" cy="${(R() * 580).toFixed(0)}" r="${(1 + R() * 2.4).toFixed(1)}" fill="${renk}" fill-opacity="${(.3 + R() * .6).toFixed(2)}"/>`; return g; };
  Object.assign(ZK, {
    'Fizik': { r: ['#101d4a', '#2c4fb8', '#69c3ff'], v: () => {
      let g = zkYild(60, ZKW, 5);
      // atom
      g += `<g transform="translate(390 230)" fill="none" stroke="${ZKW}" stroke-width="4"><ellipse rx="150" ry="52"/><ellipse rx="150" ry="52" transform="rotate(60)"/><ellipse rx="150" ry="52" transform="rotate(-60)"/></g>
        <circle cx="390" cy="230" r="26" fill="#ffd166"/><circle cx="540" cy="230" r="11" fill="#7af0ff"/><circle cx="315" cy="100" r="11" fill="#7af0ff"/><circle cx="315" cy="360" r="11" fill="#7af0ff"/>`;
      // dalga + mercek ışını
      let p = 'M0 470'; for (let x = 0; x <= 600; x += 5) p += ` L${x} ${(470 - 34 * Math.sin(x / 28)).toFixed(1)}`; g += `<path d="${p}" fill="none" stroke="#ffd166" stroke-width="4"/>`;
      g += `<g transform="translate(110 250)"><path d="M0 -110 Q38 0 0 110 Q-38 0 0 -110Z" fill="${ZKW}" fill-opacity=".25" stroke="${ZKW}" stroke-width="3"/>
        <path d="M-110 -60 L0 -60 L110 40 M-110 0 L110 0 M-110 60 L0 60 L110 -40" fill="none" stroke="#ff9a62" stroke-width="3"/></g>`;
      // sarkaç
      g += `<g stroke="${ZKW}" stroke-width="3"><line x1="200" y1="0" x2="250" y2="130"/><line x1="200" y1="0" x2="200" y2="140" stroke-dasharray="4 6" stroke-opacity=".6"/></g><circle cx="250" cy="130" r="16" fill="#ff9a62"/>`;
      g += `<text x="560" y="555" text-anchor="end" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="48" fill="${ZKW}" fill-opacity=".85">E = mc²</text>`;
      return g; } },
    'Biyoloji': { r: ['#0c4a2a', '#2e9b4f', '#c4f08a'], v: () => {
      let g = '';
      // DNA sarmalı
      for (let i = 0; i < 26; i++) { const y = 20 + i * 21, x1 = 470 + 70 * Math.sin(i / 2.2), x2 = 470 - 70 * Math.sin(i / 2.2);
        g += `<line x1="${x1.toFixed(1)}" y1="${y}" x2="${x2.toFixed(1)}" y2="${y}" stroke="${ZKW}" stroke-opacity=".55" stroke-width="3"/><circle cx="${x1.toFixed(1)}" cy="${y}" r="7" fill="#ffd166"/><circle cx="${x2.toFixed(1)}" cy="${y}" r="7" fill="#ff7aa8"/>`; }
      // yaprak
      g += `<g transform="translate(170 200) rotate(-25)"><path d="M0 -150 C 110 -90 110 90 0 150 C -110 90 -110 -90 0 -150Z" fill="#7fe08a" fill-opacity=".85"/><path d="M0 -150 L0 170" stroke="#0c4a2a" stroke-width="5"/>
        ${[-90, -45, 0, 45, 90].map(y => `<path d="M0 ${y} Q 40 ${y - 30} 70 ${y - 40} M0 ${y} Q -40 ${y - 30} -70 ${y - 40}" stroke="#0c4a2a" stroke-width="3" fill="none"/>`).join('')}</g>`;
      // hücre
      g += `<g transform="translate(200 450)"><ellipse rx="120" ry="80" fill="${ZKW}" fill-opacity=".2" stroke="${ZKW}" stroke-width="4"/><circle cx="20" cy="0" r="30" fill="#ff9a62"/><circle cx="20" cy="0" r="12" fill="#c2410c"/>
        <ellipse cx="-60" cy="-20" rx="22" ry="10" fill="#ffd166"/><ellipse cx="-50" cy="35" rx="18" ry="9" fill="#ffd166"/><ellipse cx="75" cy="40" rx="16" ry="8" fill="#ffd166"/></g>`;
      return g; } },
    'Türk Dili ve Edebiyatı': { r: ['#5a1430', '#b0365a', '#ffb39e'], v: () => {
      let g = '';
      // açık kitap
      g += `<g transform="translate(300 400)"><path d="M0 -10 C -80 -50 -180 -50 -260 -20 L-260 130 C -180 100 -80 100 0 140Z" fill="${ZKW}"/><path d="M0 -10 C 80 -50 180 -50 260 -20 L260 130 C 180 100 80 100 0 140Z" fill="#fff4ee"/>
        <path d="M0 -10 L0 140" stroke="#b0365a" stroke-width="3"/>
        ${[0, 1, 2, 3, 4].map(i => `<path d="M-230 ${10 + i * 22} C -170 ${-12 + i * 22} -90 ${-12 + i * 22} -30 ${12 + i * 22}" stroke="#d9a3b3" stroke-width="3" fill="none"/><path d="M30 ${12 + i * 22} C 90 ${-12 + i * 22} 170 ${-12 + i * 22} 230 ${10 + i * 22}" stroke="#d9a3b3" stroke-width="3" fill="none"/>`).join('')}</g>`;
      // dolma kalem
      g += `<g transform="translate(450 150) rotate(35)"><rect x="-16" y="-130" width="32" height="170" rx="10" fill="#1d1d3a"/><rect x="-16" y="-60" width="32" height="10" fill="#ffd166"/><path d="M-16 40 L16 40 L0 100Z" fill="#ffd166"/><line x1="0" y1="55" x2="0" y2="92" stroke="#1d1d3a" stroke-width="3"/></g>`;
      // harfler
      const H = [['A', 90, 140, 90], ['ş', 210, 90, 64], ['Ğ', 120, 290, 70], ['ö', 300, 200, 58], ['“ ”', 520, 330, 70], ['Ç', 40, 420, 56]];
      for (const [t, x, y, f] of H) g += `<text x="${x}" y="${y}" font-family="Georgia,'Times New Roman',serif" font-weight="700" font-size="${f}" fill="${ZKW}" fill-opacity=".8">${t}</text>`;
      return g; } },
    'Tarih': { r: ['#4a2a0c', '#a8662a', '#ffd9a0'], v: () => {
      let g = '';
      // sütunlu yapı
      g += `<g transform="translate(300 330)" fill="${ZKW}" fill-opacity=".9"><path d="M-200 -120 L0 -210 L200 -120Z"/><rect x="-210" y="-120" width="420" height="22"/>
        ${[-160, -80, 0, 80, 160].map(x => `<rect x="${x - 18}" y="-92" width="36" height="200" rx="4"/>`).join('')}<rect x="-230" y="108" width="460" height="22"/><rect x="-250" y="130" width="500" height="22"/></g>`;
      // kum saati
      g += `<g transform="translate(90 110)"><rect x="-44" y="-70" width="88" height="12" rx="4" fill="#ffd166"/><rect x="-44" y="58" width="88" height="12" rx="4" fill="#ffd166"/>
        <path d="M-34 -58 L34 -58 L4 0 L34 58 L-34 58 L-4 0Z" fill="${ZKW}" fill-opacity=".25" stroke="${ZKW}" stroke-width="3"/><path d="M-22 -46 L22 -46 L2 -8Z M-26 54 L26 54 L0 26Z" fill="#ffd166"/></g>`;
      // parşömen
      g += `<g transform="translate(500 90) rotate(8)"><rect x="-70" y="-50" width="140" height="100" fill="#fff1d6"/><circle cx="-70" cy="0" r="50" fill="none"/>
        <rect x="-80" y="-60" width="16" height="120" rx="8" fill="#d99a5a"/><rect x="64" y="-60" width="16" height="120" rx="8" fill="#d99a5a"/>
        ${[0, 1, 2, 3].map(i => `<line x1="-50" y1="${-30 + i * 18}" x2="50" y2="${-30 + i * 18}" stroke="#a8662a" stroke-width="3"/>`).join('')}</g>`;
      g += `<text x="300" y="555" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="40" fill="${ZKW}" fill-opacity=".8" letter-spacing="8">1071 · 1453 · 1923</text>`;
      return g; } },
    'İngilizce': { r: ['#0e2a5c', '#c8283c', '#ffb0b8'], v: () => {
      let g = '';
      // konuşma balonları
      g += `<g><path d="M60 90 h260 a30 30 0 0 1 30 30 v100 a30 30 0 0 1 -30 30 h-190 l-50 46 v-46 h-20 a30 30 0 0 1 -30 -30 v-100 a30 30 0 0 1 30 -30z" fill="${ZKW}" fill-opacity=".92"/>
        <text x="190" y="195" text-anchor="middle" font-family="Arial" font-weight="900" font-size="64" fill="#0e2a5c">Hello!</text></g>
        <g><path d="M300 300 h230 a30 30 0 0 1 30 30 v90 a30 30 0 0 1 -30 30 h-20 v46 l-50 -46 h-160 a30 30 0 0 1 -30 -30 v-90 a30 30 0 0 1 30 -30z" fill="#ffd166"/>
        <text x="415" y="398" text-anchor="middle" font-family="Arial" font-weight="900" font-size="54" fill="#0e2a5c">ABC</text></g>`;
      // kelimeler
      const K = [['book', 460, 140, 40], ['school', 80, 420, 38], ['friend', 70, 520, 34], ['world', 470, 230, 34]];
      for (const [t, x, y, f] of K) g += `<text x="${x}" y="${y}" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="${f}" fill="${ZKW}" fill-opacity=".75">${t}</text>`;
      return g; } },
    'Din Kültürü ve Ahlak Bilgisi': { r: ['#0b3b3a', '#1f7f74', '#c8f0d8'], v: () => {
      let g = '';
      // geometrik desen (sekiz köşeli yıldız)
      const yz = (cx, cy, r, op) => { let d = ''; for (let i = 0; i < 16; i++) { const a = Math.PI / 8 * i, rr = i % 2 ? r * .72 : r; d += (i ? 'L' : 'M') + (cx + rr * Math.cos(a)).toFixed(1) + ' ' + (cy + rr * Math.sin(a)).toFixed(1); } return `<path d="${d}Z" fill="none" stroke="${ZKW}" stroke-opacity="${op}" stroke-width="2.5"/>`; };
      for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) g += yz(50 + i * 100 + (j % 2) * 50, 50 + j * 100, 40, .16);
      // kubbe ve minare silueti
      g += `<g fill="${ZKW}" fill-opacity=".92"><path d="M170 470 L170 360 Q300 210 430 360 L430 470Z"/><rect x="140" y="460" width="320" height="40"/><path d="M296 222 L304 222 L300 196Z"/>
        <rect x="92" y="240" width="26" height="260"/><path d="M88 240 L105 180 L122 240Z"/><rect x="482" y="240" width="26" height="260"/><path d="M478 240 L495 180 L512 240Z"/>
        <rect x="86" y="320" width="38" height="8"/><rect x="476" y="320" width="38" height="8"/></g>
        <path d="M300 120 a36 36 0 1 0 22 64 a30 30 0 1 1 -22 -64z" fill="#ffd166"/>`;
      g += `<rect x="0" y="500" width="600" height="80" fill="#0b3b3a" fill-opacity=".6"/>`;
      return g; } },
    'Felsefe': { r: ['#2b1f45', '#6a4c93', '#e5c8ff'], v: () => {
      let g = zkYild(40, ZKW, 9);
      // düşünen baş silueti + çark
      g += `<g transform="translate(250 300)"><path d="M-120 200 L-120 120 C -170 80 -170 -40 -110 -100 C -40 -170 90 -150 130 -60 C 150 -20 150 10 170 40 L140 50 C 140 90 120 110 80 110 L60 110 L60 200Z" fill="${ZKW}" fill-opacity=".9"/>
        <g transform="translate(-10 -20)" fill="none" stroke="#6a4c93" stroke-width="10"><circle r="42"/>${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<line x1="0" y1="-42" x2="0" y2="-60" transform="rotate(${a})"/>`).join('')}</g><circle cx="-10" cy="-20" r="14" fill="#6a4c93"/></g>`;
      // soru işareti ve ampul
      g += `<text x="470" y="200" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="170" fill="#ffd166">?</text>`;
      g += `<g transform="translate(500 400)"><circle r="40" fill="#ffd166" fill-opacity=".9"/><rect x="-18" y="38" width="36" height="26" rx="5" fill="${ZKW}"/>${[0, 60, 120, 180, 240, 300].map(a => `<line x1="0" y1="-56" x2="0" y2="-72" stroke="#ffd166" stroke-width="5" stroke-linecap="round" transform="rotate(${a})"/>`).join('')}</g>`;
      return g; } },
    'Görsel Sanatlar': { r: ['#5c1a5e', '#d1437a', '#ffd27a'], v: () => {
      let g = '';
      // palet
      g += `<g transform="translate(260 300) rotate(-10)"><path d="M0 -170 C 150 -170 240 -70 220 40 C 205 120 120 110 100 150 C 80 200 30 190 -40 180 C -180 160 -230 40 -200 -60 C -170 -140 -90 -170 0 -170Z" fill="#fff4e0"/><ellipse cx="60" cy="90" rx="34" ry="26" fill="#d1437a" fill-opacity=".35"/>
        <circle cx="-120" cy="-40" r="30" fill="#ff4d6d"/><circle cx="-60" cy="-110" r="30" fill="#ffd166"/><circle cx="30" cy="-120" r="30" fill="#3ec1d3"/><circle cx="120" cy="-80" r="30" fill="#5ee08a"/><circle cx="-110" cy="60" r="30" fill="#7b5cff"/></g>`;
      // fırça
      g += `<g transform="translate(470 210) rotate(40)"><rect x="-10" y="-200" width="20" height="210" rx="9" fill="#8b5a2b"/><rect x="-13" y="0" width="26" height="40" fill="#c0c7d2"/><path d="M-13 40 C -16 80 0 110 0 120 C 0 110 16 80 13 40Z" fill="#ff4d6d"/></g>`;
      g += `<path d="M30 520 C 150 450 260 560 380 490 S 560 470 600 520" fill="none" stroke="#3ec1d3" stroke-width="22" stroke-linecap="round" stroke-opacity=".85"/>`;
      return g; } },
    'Müzik': { r: ['#121a40', '#3a3fb0', '#ff9ad5'], v: () => {
      let g = '';
      // porte
      for (let i = 0; i < 5; i++) g += `<path d="M0 ${300 + i * 22} C 150 ${260 + i * 22} 300 ${340 + i * 22} 600 ${290 + i * 22}" fill="none" stroke="${ZKW}" stroke-opacity=".7" stroke-width="3"/>`;
      // notalar
      const N = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse rx="22" ry="15" transform="rotate(-20)" fill="${ZKW}"/><rect x="18" y="-110" width="7" height="110" fill="${ZKW}"/><path d="M25 -110 C 60 -90 70 -60 50 -30 C 58 -60 45 -75 25 -80Z" fill="${ZKW}"/></g>`;
      g += N(120, 330, 1) + N(260, 330, 1.2) + N(420, 300, 1);
      // sol anahtarı yerine gitar
      g += `<g transform="translate(470 150) rotate(30)"><ellipse cx="0" cy="60" rx="62" ry="70" fill="#ffd166"/><ellipse cx="0" cy="-20" rx="48" ry="52" fill="#ffd166"/><circle cx="0" cy="40" r="20" fill="#121a40"/>
        <rect x="-9" y="-200" width="18" height="190" fill="#8b5a2b"/><rect x="-16" y="-230" width="32" height="36" rx="6" fill="#8b5a2b"/>${[-6, -2, 2, 6].map(x => `<line x1="${x}" y1="-200" x2="${x}" y2="100" stroke="${ZKW}" stroke-width="1.2"/>`).join('')}</g>`;
      g += `<g fill="${ZKW}" fill-opacity=".85"><text x="80" y="170" font-family="Georgia,serif" font-size="120">♪</text><text x="250" y="520" font-family="Georgia,serif" font-size="96">♫</text></g>`;
      return g; } },
    'Beden Eğitimi ve Spor': { r: ['#7a2a00', '#e2611c', '#ffd166'], v: () => {
      let g = '';
      // saha çizgileri
      g += `<g fill="none" stroke="${ZKW}" stroke-opacity=".35" stroke-width="4"><rect x="30" y="30" width="540" height="520" rx="10"/><line x1="30" y1="290" x2="570" y2="290"/><circle cx="300" cy="290" r="70"/></g>`;
      // basketbol topu
      g += `<g transform="translate(200 200)"><circle r="100" fill="#ff8a3d" stroke="#5a1d00" stroke-width="5"/><g fill="none" stroke="#5a1d00" stroke-width="5"><line x1="-100" x2="100"/><line y1="-100" y2="100"/><path d="M-70 -70 C -20 -30 -20 30 -70 70"/><path d="M70 -70 C 20 -30 20 30 70 70"/></g></g>`;
      // futbol topu
      g += `<g transform="translate(430 400)"><circle r="78" fill="${ZKW}" stroke="#222" stroke-width="4"/><path d="M0 -26 L25 -8 L15 22 L-15 22 L-25 -8Z" fill="#222"/>
        ${[0, 72, 144, 216, 288].map(a => `<g transform="rotate(${a})"><line x1="0" y1="-26" x2="0" y2="-56" stroke="#222" stroke-width="4"/><path d="M-18 -64 L18 -64 L10 -78 L-10 -78Z" fill="#222"/></g>`).join('')}</g>`;
      // düdük / kupa
      g += `<g transform="translate(470 140)"><path d="M-50 -60 L50 -60 L40 0 C 30 30 -30 30 -40 0Z" fill="#ffd166"/><path d="M-50 -50 C -90 -50 -90 0 -44 0 M50 -50 C 90 -50 90 0 44 0" fill="none" stroke="#ffd166" stroke-width="8"/><rect x="-8" y="22" width="16" height="30" fill="#ffd166"/><rect x="-36" y="50" width="72" height="16" rx="4" fill="#ffd166"/></g>`;
      return g; } },
    'Bilişim Teknolojileri': { r: ['#06202e', '#0b6b8a', '#5ef0e0'], v: () => {
      let g = '';
      // devre yolları
      const Y = [[0, 80, 160, 80, 220, 140, 340], [600, 470, 470, 400, 380, 400], [0, 520, 120, 520, 180, 460, 300]];
      for (let i = 0; i < 12; i++) { const y = 30 + i * 48; g += `<path d="M0 ${y} H${120 + (i * 37) % 160} l30 30 H${360 + (i * 53) % 200}" fill="none" stroke="${ZKW}" stroke-opacity=".18" stroke-width="3"/><circle cx="${360 + (i * 53) % 200}" cy="${y + 30}" r="6" fill="${ZKW}" fill-opacity=".3"/>`; }
      // dizüstü
      g += `<g transform="translate(300 330)"><rect x="-190" y="-170" width="380" height="240" rx="16" fill="#0d2233" stroke="${ZKW}" stroke-width="5"/><rect x="-170" y="-150" width="340" height="200" rx="6" fill="#0b6b8a"/>
        <path d="M-230 80 L230 80 L200 110 L-200 110Z" fill="${ZKW}"/>
        <text x="-140" y="-95" font-family="Courier New,monospace" font-weight="700" font-size="30" fill="#5ef0e0">&lt;kod&gt;</text><text x="-120" y="-50" font-family="Courier New,monospace" font-weight="700" font-size="30" fill="#ffd166">if (x &gt; 0)</text>
        <text x="-90" y="-5" font-family="Courier New,monospace" font-weight="700" font-size="30" fill="${ZKW}">yaz("Merhaba")</text><text x="-140" y="35" font-family="Courier New,monospace" font-weight="700" font-size="30" fill="#5ef0e0">&lt;/kod&gt;</text></g>`;
      g += `<text x="300" y="540" text-anchor="middle" font-family="Courier New,monospace" font-weight="700" font-size="34" fill="${ZKW}" fill-opacity=".55" letter-spacing="6">01001 10110 01101</text>`;
      return g; } },
    '_genel': { r: ['#0f2147', '#22a6c9', '#bdf3ff'], v: () => {
      let g = '';
      // kitap yığını + kalem
      const K = [['#ff7a59', 0], ['#ffd166', 1], ['#5ee08a', 2], ['#7fb2ff', 3]];
      for (const [c, i] of K) g += `<rect x="${170 + i * 8}" y="${430 - i * 56}" width="${260 - i * 16}" height="50" rx="8" fill="${c}"/><rect x="${185 + i * 8}" y="${440 - i * 56}" width="${230 - i * 16}" height="8" fill="${ZKW}" fill-opacity=".6"/>`;
      g += `<g transform="translate(450 160) rotate(30)"><rect x="-14" y="-130" width="28" height="200" fill="#ffd166"/><path d="M-14 70 L14 70 L0 110Z" fill="#f4c07a"/><path d="M-5 96 L5 96 L0 110Z" fill="#333"/><rect x="-14" y="-150" width="28" height="22" fill="#ff7aa8"/></g>`;
      g += zkYild(30, ZKW, 2);
      return g; } },
  });
    ZK['Almanca'] = ZK['İngilizce']; ZK['Yabancı Dil'] = ZK['İngilizce'];
  let zkNo = 0;
  function zkSVG(ad) {
    const z = ZK[ad] || ZK._genel; const [a, b, c] = z.r, u = 'z' + (++zkNo);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 580" preserveAspectRatio="xMidYMax slice" style="display:block"><defs><linearGradient id="${u}G" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".65" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>
      <radialGradient id="${u}K" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff" stop-opacity=".35"/><stop offset=".6" stop-color="#ffffff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></radialGradient></defs>
      <rect width="600" height="580" fill="url(#${u}G)"/>${z.v().replace(/#zkKure/g, '#' + u + 'K')}</svg>`;
  }
  function zkSayfa(ad, sinif, O) {
    const [a, b] = (ZK[ad] || ZK._genel).r, U = ad.toLocaleUpperCase('tr');
    const S = U.length > 14 && / VE /.test(U) ? [U.slice(0, U.lastIndexOf(' VE ')), U.slice(U.lastIndexOf(' VE ') + 1)] : [U], en = Math.max(...S.map(x => x.length));
    const pt = Math.max(40, Math.min(120, Math.floor(180 / (en * 0.70) * 2.835))), snPt = String(sinif || '').length > 4 ? 120 : 150;
    return `<section class="sy" style="--a:${a};--b:${b}"><div class="arka">${zkSVG(ad)}</div><div class="perde"></div>
    <div class="kb"><img src="${LOGO()}" alt=""><div><b>ÜMRANİYE MERKEZ ANADOLU LİSESİ</b><span>${esc(egitimYili())} Eğitim Öğretim Yılı</span></div></div>
    <div class="orta">${sinif ? `<div class="sn" style="font-size:${snPt}pt">${esc(sinif)}</div>` : ''}<h1 style="font-size:${pt}pt">${S.map(esc).join('<br>')}</h1><h2>ZÜMRESİ</h2></div>
    ${O.length ? `<div class="og"><small>ZÜMRE ÖĞRETMENLERİ</small><div>${O.map(x => `<span>${esc(C.baslik(x))}</span>`).join('')}</div></div>` : ''}</section>`;
  }
  const ZK_CSS = `@page{size:A4 portrait;margin:0}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}body{margin:0;font-family:Arial,"Liberation Sans",Helvetica,sans-serif;color:#0f2147;background:#ccd3dc}.sy{position:relative;width:210mm;height:297mm;background:#fff;margin:0 auto 8mm;padding:14mm 14mm 13mm;display:flex;flex-direction:column;page-break-after:always;overflow:hidden}@media print{body{background:#fff}.sy{margin:0}}.arka{position:absolute;inset:0;opacity:.30}.arka svg{width:100%;height:100%;display:block}.perde{position:absolute;inset:0;background:radial-gradient(ellipse 75% 45% at 50% 52%,rgba(255,255,255,.93) 0,rgba(255,255,255,.80) 55%,rgba(255,255,255,.35) 100%)}.kb,.orta,.og{position:relative}.kb{display:flex;align-items:center;gap:4mm;background:rgba(255,255,255,.88);border-radius:4mm;padding:2.5mm 4mm;align-self:flex-start}.kb img{height:15mm}.kb b{display:block;font-size:13pt;letter-spacing:.4px}.kb span{font-size:10pt;color:#5a6b85}.orta{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}.sn{font-size:150pt;font-weight:900;line-height:.95;color:var(--a);letter-spacing:-3px}.orta h1{margin:8mm 0 0;line-height:1;font-weight:900;letter-spacing:-1px;color:var(--a);white-space:nowrap}.orta h2{margin:4mm 0 0;font-size:30pt;letter-spacing:14px;font-weight:700;color:var(--b);padding-left:14px}.og{background:rgba(255,255,255,.9);border-radius:4mm;padding:4mm 5mm}.og small{font-size:9pt;letter-spacing:3px;color:#5a6b85;font-weight:700}.og div{display:flex;flex-wrap:wrap;gap:2mm 7mm;margin-top:2.5mm;font-size:15pt;font-weight:700}`;
  const zkBelge = (L) => `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Zümre kapı kartları</title><style>${ZK_CSS}.sy:last-child{page-break-after:auto}</style></head><body>${L.map(x => zkSayfa(x.ad, x.sinif, x.O)).join('')}</body></html>`;
  // ---- Zümreye sınıf ata (29 Kasım 2026): her zümreye bir derslik; ilk açılışta 9-A'dan başlayarak sırayla önerilir. Kayıt: umal_idari 'zumre:sinif:<yıl>' = { A: { zümre: sınıf } }
  const ZS = { acik: false, A: null, degisti: false };
  const zsSiralar = () => { const S = siniflar(), i = S.indexOf('9-A'); const j = i >= 0 ? i : Math.max(0, S.findIndex(s => /^9-/.test(s))); return S.slice(j).concat(S.slice(0, j)); };
  const zsSirayla = () => { const S = zsSiralar(), A = {}; zmZumreler().forEach((z, i) => { if (S[i]) A[z.ad] = S[i]; }); return A; };
  async function zsAc() {
    kok.innerHTML = '<div class="soluk">Yükleniyor…</div>';
    try { const v = await oku('zumre:sinif:' + ZM.yil); ZS.A = v && v.A ? v.A : null; } catch (e) { ZS.A = null; }
    ZS.degisti = false; if (!ZS.A || !Object.keys(ZS.A).length) { ZS.A = zsSirayla(); ZS.degisti = true; }
    ZS.acik = true; zsCiz();
  }
  function zsCiz() {
    const L = zmZumreler(), S = siniflar(), kul = {}; for (const [z, s] of Object.entries(ZS.A || {})) if (s) (kul[s] = kul[s] || []).push(z);
    kok.innerHTML = bas('Zümre Tutanakları', `${esc(ZM.yil)} · Zümreye sınıf ata`, '<button class="ikincil" data-zsx="geri"><ok-s class=t></ok-s> Tutanaklara dön</button><button class="ikincil" data-zsx="sirayla">Sırayla ata (9-A\'dan)</button><button class="ikincil" data-zsx="kaydet">Kaydet</button><button class="birincil" data-zsx="hepsi">Kapı kartlarını yazdır</button>') +
      `<div class="kart id-not">Her zümreye bir derslik verin. İlk açılışta zümreler <b>9-A'dan başlayarak</b> sırayla atanır; istediğinizi değiştirebilirsiniz. <b>Kapı kartı</b>, dersliğin kapısına asılacak A4 çıktıdır: derslik ve zümre adı büyük, arkasında derse özel çizim.${ZS.degisti ? ' <b style="color:#ffd43b">Henüz kaydedilmedi.</b>' : ''}</div>
      ${L.length ? `<div class="kart"><div class="id-kaydir"><table class="id-liste" style="width:100%"><thead><tr><th>Zümre</th><th style="width:90px;text-align:center">Öğretmen</th><th style="width:170px">Derslik</th><th style="width:130px"></th></tr></thead><tbody>
      ${L.map(z => { const s = (ZS.A || {})[z.ad] || '', cift = s && kul[s] && kul[s].length > 1; return `<tr><td><b>${esc(z.ad)}</b></td><td style="text-align:center">${z.O.length}</td>
        <td><select data-zssec="${esc(z.ad)}" style="width:100%;${cift ? 'border-color:#ff9a3a' : ''}"><option value="">Seçilmedi</option>${S.map(x => `<option ${x === s ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>${cift ? `<small style="display:block;color:#ff9a3a;margin-top:3px">Bu derslik ${kul[s].length} zümrede</small>` : ''}</td>
        <td><button class="ikincil" data-zskart="${esc(z.ad)}">Kapı kartı</button></td></tr>`; }).join('')}
      </tbody></table></div><div id="idBilgi" class="id-bilgi"></div></div>` : '<div class="kart soluk">Ders programında öğretmen bulunamadı.</div>'}`;
  }
  const zsKart = ad => { const z = zmZumreler().find(x => x.ad === ad); return { ad, sinif: (ZS.A || {})[ad] || '', O: z ? z.O : [] }; };
  async function zsTik(b) {
    const d = b.dataset, k = d.zsx;
    if (d.zskart) { C.belgeOnizle(zkBelge([zsKart(d.zskart)]), d.zskart + ' zümresi kapı kartı', false); return true; }
    if (k === 'geri') { if (ZS.degisti && !await onayla('Derslik ataması kaydedilmedi. Yine de dönülsün mü?')) return true; ZS.acik = false; zmCiz(); return true; }
    if (k === 'sirayla') { if (Object.values(ZS.A || {}).some(Boolean) && !await onayla("Bütün zümreler 9-A'dan başlayarak yeniden sırayla atansın mı?")) return true; ZS.A = zsSirayla(); ZS.degisti = true; zsCiz(); return true; }
    if (k === 'kaydet') { try { await yaz('zumre:sinif:' + ZM.yil, { A: ZS.A }); ZS.degisti = false; zsCiz(); bilgi('Kaydedildi.', 'yesil'); } catch (e) { bilgi('Kaydedilemedi: ' + C.hataYaz(e), 'kirmizi'); } return true; }
    if (k === 'hepsi') { const L = zmZumreler().map(z => zsKart(z.ad)); if (!L.length) return true; C.belgeOnizle(zkBelge(L), 'Zümre kapı kartları', false); return true; }
    return false;
  }
  async function zmTik(ev) {
    const b = ev.target.closest('button'); if (!b) return false; const d = b.dataset, V = ZM.V[ZM.don], k = d.zmx;
    if (d.zsx || d.zskart) return zsTik(b);
    if (k === 'sinifata') { zsAc(); return true; }
    if (d.zmdon) { if (ZM.degisti && !await onayla('Kaydedilmemiş değişiklikler var. Yine de geçilsin mi?')) return true; if (ZM.degisti) { ZM.V[ZM.don] = (await oku(`zumre:${ZM.yil}:${ZM.don}`)) || zmBos(); } ZM.don = d.zmdon; ZM.oneri = null; ZM.degisti = false; zmCiz(); return true; }
    if (d.zmz) { ZM.z = d.zmz; zmCiz(); return true; }
    if (d.zmogr) { const x = zmKayit(V, ZM.z), S_ = new Set(x.yok || []); if (S_.has(d.zmogr)) S_.delete(d.zmogr); else S_.add(d.zmogr); x.yok = [...S_]; ZM.degisti = true; zmCiz(); return true; }
    if (k === 'ogrekle') { const a = await girdiAl('Eklenecek öğretmenin adı soyadı', ''); if (!a || !a.trim()) return true; const x = zmKayit(V, ZM.z); x.ek = [...(x.ek || []), a.trim()]; ZM.degisti = true; zmCiz(); return true; }
    if (k === 'gundemdon') { const x = zmKayit(V, ZM.z); delete x.gundem; ZM.degisti = true; zmCiz(); return true; }
    if (k === 'kaydet') { try { await zmKaydet(); zmCiz(); bilgi('Kaydedildi.', 'yesil'); } catch (e) { bilgi('Kaydedilemedi: ' + C.hataYaz(e), 'kirmizi'); } return true; }
    if (k === 'yapistir') { const t = await girdiAl('MEB yazısının metnini buraya yapıştırın', ''); if (t && t.trim()) await zmYaziIsle('Yapıştırılan metin', t); return true; }
    if (k === 'vazgec') { ZM.oneri = null; zmCiz(); return true; }
    if (k === 'uygula') { const ta = kok.querySelector('[data-zmoneri]'), G = String(ta ? ta.value : '').split('\n').map(s => s.trim()).filter(Boolean); if (!G.length) { uyar('Gündem boş.'); return true; }
      const ozel = Object.values(V.Z || {}).filter(x => x.gundem).length;
      if (!await onayla(`Bu ${G.length} madde ${ZM_DONEM.find(q => q[0] === ZM.don)[1].toLocaleLowerCase(tr)}nın gündemi olacak${ozel ? `; ${ozel} zümrenin kendine özel gündemi de bununla değişecek` : ''}. Uygulansın mı?`)) return true;
      V.yazi = { ad: ZM.oneri.ad, metin: ZM.oneri.metin, tarih: bugun() }; V.gundem = G.join('\n'); for (const x of Object.values(V.Z || {})) delete x.gundem; ZM.oneri = null;
      try { await zmKaydet(); zmCiz(); bilgi('Gündem bu dönemin bütün zümrelerine uygulandı ve kaydedildi.', 'yesil'); } catch (e) { ZM.degisti = true; zmCiz(); bilgi('Kaydedilemedi: ' + C.hataYaz(e), 'kirmizi'); } return true; }
    if (k === 'yazisil') { if (!await onayla('Yüklenen yazı kaldırılsın, gündem okulun hazır maddelerine dönsün mü?')) return true; V.yazi = null; V.gundem = ''; try { await zmKaydet(); } catch (e) { ZM.degisti = true; } zmCiz(); return true; }
    if (k === 'yazdir') { if (!ZM.z) return true; C.belgeOnizle(zmBelge([ZM.z]), `Zümre tutanağı · ${ZM.z}`, false); return true; }
    if (k === 'bos') { if (!ZM.z) return true; C.belgeOnizle(zmBelge([ZM.z], true), `Zümre tutanağı · ${ZM.z} · boş`, false); return true; }
    if (k === 'hepsi') { const L = zmZumreler(); if (!L.length) return true; C.belgeOnizle(zmBelge(L.map(z => z.ad)), 'Zümre tutanakları · ' + ZM_DONEM.find(q => q[0] === ZM.don)[1], false); return true; }
    return false;
  }
  function zmGirdi(ev) { const t = ev.target, d = t.dataset; if (!d.zm || !ZM.z) return; const x = zmKayit(ZM.V[ZM.don], ZM.z);
    if (d.zm === 'gundem') { if (t.value.trim() === zmDonemGundem(ZM.V[ZM.don], ZM.don).trim()) delete x.gundem; else x.gundem = t.value; } else x[d.zm] = t.value; ZM.degisti = true; }

  // ================================================================ 11) DİLEK VE ŞİKÂYETLER (26 Kasım 2026)
  // Okul sitesindeki formdan gelen dilek, öneri, şikâyet ve teşekkürler. Tablo: umal_dilek (yalnız bas/yonetici okur ve günceller).
  const DL_TUR = { dilek: ['Dilek', '#60a5fa'], oneri: ['Öneri', '#a78bfa'], sikayet: ['Şikâyet', '#f87171'], tesekkur: ['Teşekkür', '#4ade80'] };
  const DL_KIM = { veli: 'Veli', ogrenci: 'Öğrenci', mezun: 'Mezun', vatandas: 'Vatandaş', diger: 'Diğer' };
  const DL_DUR = { yeni: ['Yeni', '#ffd43b'], inceleniyor: ['İnceleniyor', '#60a5fa'], cevaplandi: ['Cevaplandı', '#4ade80'], kapandi: ['Kapandı', '#94a3b8'] };
  const DL = { L: [], filtre: 'acik', tur: '', ac: '', degisti: false };
  async function dilek() {
    kok.innerHTML = '<div class="soluk">Yükleniyor…</div>';
    const { data, error } = await C.sb.from('umal_dilek').select('*').order('tarih', { ascending: false }).limit(500);
    if (error) { kok.innerHTML = bas('Dilek ve Şikâyetler') + `<div class="kart">${/umal_dilek|relation|does not exist|schema cache/i.test(error.message || '') ? 'Bu bölüm için veritabanı kurulumu gerekiyor: <b>veritabani/sql/20261126230000_umal_dilek.sql</b> dosyası Supabase SQL düzenleyicisinde bir kez çalıştırılmalı.' : esc(C.hataYaz(error))}</div>`; return; }
    DL.L = data || []; dlCiz();
  }
  const dlTarih = t => { const d = new Date(t); return d.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' }) + ' ' + d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }); };
  const dlEt = ([ad, r]) => `<span style="display:inline-block;padding:2px 9px;border-radius:99px;font-size:11.5px;font-weight:700;background:${r}22;color:${r}">${ad}</span>`;
  function dlCiz() {
    const L = DL.L, say = k => L.filter(x => x.durum === k).length;
    const G = L.filter(x => (DL.filtre === 'hepsi' || (DL.filtre === 'acik' ? ['yeni', 'inceleniyor'].includes(x.durum) : x.durum === DL.filtre)) && (!DL.tur || x.tur === DL.tur));
    const cip = (k, ad, n) => `<button class="cip ${DL.filtre === k ? 'secili' : ''}" data-dlf="${k}">${ad}${n != null ? ` · ${n}` : ''}</button>`;
    kok.innerHTML = bas('Dilek ve Şikâyetler', 'Okul sitesindeki formdan gelen mesajlar · yalnız idare görür', '<button class="ikincil" data-dlx="yenile">Yenile</button><button class="birincil" data-dlx="yazdir">Listeyi yazdır</button>') +
      `<div class="kart"><div class="cipler">${cip('acik', 'Açık', say('yeni') + say('inceleniyor'))}${cip('yeni', 'Yeni', say('yeni'))}${cip('cevaplandi', 'Cevaplandı', say('cevaplandi'))}${cip('kapandi', 'Kapandı', say('kapandi'))}${cip('hepsi', 'Hepsi', L.length)}</div>
        <div class="cipler" style="margin-top:8px"><button class="cip ${!DL.tur ? 'secili' : ''}" data-dlt="">Bütün türler</button>${Object.entries(DL_TUR).map(([k, v]) => `<button class="cip ${DL.tur === k ? 'secili' : ''}" data-dlt="${k}">${v[0]} · ${L.filter(x => x.tur === k).length}</button>`).join('')}</div><div id="idBilgi" class="id-bilgi"></div></div>
      ${G.map(x => { const ac = DL.ac === x.id; return `<div class="kart" style="${x.durum === 'yeni' ? 'border-color:rgba(255,212,59,.55)' : ''}">
        <button data-dlac="${esc(x.id)}" style="all:unset;cursor:pointer;display:block;width:100%">
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${dlEt(DL_TUR[x.tur] || ['?', '#999'])}${dlEt(DL_DUR[x.durum] || ['?', '#999'])}<b style="font-size:15px">${esc(x.konu)}</b><span class="soluk kucuk" style="margin-left:auto">${esc(dlTarih(x.tarih))}</span></div>
          <div class="soluk kucuk" style="margin-top:4px">${esc(DL_KIM[x.kim] || x.kim)}${x.ad ? ' · ' + esc(x.ad) : ' · adsız'}${x.iletisim ? ' · ' + esc(x.iletisim) : ''}</div>
          <div style="margin-top:8px;white-space:pre-wrap;line-height:1.55;${ac ? '' : 'display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden'}">${esc(x.metin)}</div></button>
        ${ac ? `<div style="margin-top:12px;border-top:1px solid rgba(255,255,255,.1);padding-top:10px"><span class="id-et" style="margin-top:0">Durum</span><div class="cipler">${Object.entries(DL_DUR).map(([k, v]) => `<button class="cip ${x.durum === k ? 'secili' : ''}" data-dldur="${esc(x.id)}|${k}">${v[0]}</button>`).join('')}</div>
          <label style="display:block;margin-top:10px">İdare notu <span class="soluk kucuk">(yalnız idare görür: kim ilgilendi, ne yapıldı)</span><textarea data-dlnot="${esc(x.id)}" rows="3" style="width:100%">${esc(x.idare_notu || '')}</textarea></label>
          <div class="dugmeler" style="justify-content:flex-start;margin:8px 0 0"><button class="birincil" data-dlkaydet="${esc(x.id)}">Notu kaydet</button>${x.guncelleyen ? `<span class="soluk kucuk">Son işlem: ${esc(x.guncelleyen)} · ${esc(dlTarih(x.guncel))}</span>` : ''}</div></div>` : ''}</div>`; }).join('') || '<div class="kart soluk">Bu filtrede mesaj yok.</div>'}`;
  }
  async function dlGuncelle(id, alan) {
    const { error } = await C.sb.from('umal_dilek').update({ ...alan, guncel: new Date().toISOString(), guncelleyen: C.eposta }).eq('id', id);
    if (error) throw error; const x = DL.L.find(y => y.id === id); if (x) Object.assign(x, alan, { guncel: new Date().toISOString(), guncelleyen: C.eposta });
  }
  async function dlTik(ev) {
    const b = ev.target.closest('button'); if (!b) return false; const d = b.dataset;
    if (d.dlf) { DL.filtre = d.dlf; dlCiz(); return true; }
    if (d.dlt !== undefined) { DL.tur = d.dlt; dlCiz(); return true; }
    if (d.dlac) { DL.ac = DL.ac === d.dlac ? '' : d.dlac; const x = DL.L.find(y => y.id === d.dlac);
      if (DL.ac && x && x.durum === 'yeni') { try { await dlGuncelle(x.id, { durum: 'inceleniyor' }); } catch (e) {} } dlCiz(); return true; }
    if (d.dldur) { const [id, k] = d.dldur.split('|'); try { await dlGuncelle(id, { durum: k }); dlCiz(); bilgi('Durum kaydedildi.', 'yesil'); } catch (e) { bilgi('Kaydedilemedi: ' + C.hataYaz(e), 'kirmizi'); } return true; }
    if (d.dlkaydet) { const t = kok.querySelector(`[data-dlnot="${d.dlkaydet}"]`); try { await dlGuncelle(d.dlkaydet, { idare_notu: (t ? t.value : '').slice(0, 2000) || null }); DL.degisti = false; dlCiz(); bilgi('Not kaydedildi.', 'yesil'); } catch (e) { bilgi('Kaydedilemedi: ' + C.hataYaz(e), 'kirmizi'); } return true; }
    if (d.dlx === 'yenile') { await dilek(); return true; }
    if (d.dlx === 'yazdir') { const G = DL.L.filter(x => (DL.filtre === 'hepsi' || (DL.filtre === 'acik' ? ['yeni', 'inceleniyor'].includes(x.durum) : x.durum === DL.filtre)) && (!DL.tur || x.tur === DL.tur));
      C.belgeOnizle(dyBelgeKabuk('Dilek ve şikâyetler', `<section class="sy">${dyUst()}<h1>DİLEK, ÖNERİ VE ŞİKÂYET LİSTESİ</h1><table><thead><tr><th style="width:8mm">#</th><th style="width:26mm">Tarih</th><th style="width:20mm">Tür</th><th style="width:34mm">Gönderen</th><th>Konu ve mesaj</th><th style="width:22mm">Durum</th><th style="width:50mm">İdare notu</th></tr></thead><tbody>
        ${G.map((x, i) => `<tr><td style="text-align:center">${i + 1}</td><td>${esc(dlTarih(x.tarih))}</td><td>${esc((DL_TUR[x.tur] || [''])[0])}</td><td>${esc(DL_KIM[x.kim] || '')}${x.ad ? '<br>' + esc(x.ad) : ''}${x.iletisim ? '<br>' + esc(x.iletisim) : ''}</td><td><b>${esc(x.konu)}</b><br>${esc(x.metin)}</td><td>${esc((DL_DUR[x.durum] || [''])[0])}</td><td>${esc(x.idare_notu || '')}</td></tr>`).join('')}</tbody></table>
        <div class="imz"><div></div><div>${esc(MUDUR)}<br>Okul Müdürü</div></div></section>`, true), 'Dilek ve şikâyet listesi', true); return true; }
    return false;
  }
  function dlGirdi(ev) { if (ev.target.dataset.dlnot) DL.degisti = true; }

  // ================================================================ 15) SOSYAL ETKİNLİKLER (27 Kasım 2026)
  // Dayanak: Ortaöğretim Kurumları Yönetmeliği m.18 (kulüp faaliyetleri, sosyal sorumluluk çalışmaları, geziler, törenler okulda ya da
  // müdürlükçe belirlenen yerde) ve bu maddenin bağlandığı MEB Eğitim Kurumları Sosyal Etkinlikler Yönetmeliği: her öğrenci en az bir
  // kulübe üye (m.8/4), kulüp danışman öğretmeni ve öğrenci temsilcisi (m.16, m.17), Sosyal Etkinlikler Kurulu (m.6: müdür/müdür yrd.,
  // 3 öğretmen, 2 öğrenci, 1 veli), izinler (m.13: okul/ilçe/il içi müdürlük, ilçe dışında 3 gün önce MEM'e bilgi, il dışı mülki amir,
  // yurt dışı valilik), gezi (m.10: 40 öğrenciye 1–2 öğretmen + kafile başkanı, EK-5 veli izin belgesi), belgeler (EK-1 katılım,
  // EK-2 başarı, EK-3 teşekkür). Kayıt: umal_idari 'sosyal:<yıl>'. Fotoğraflar özel depoda (umal-etkinlik), yalnız idare görür.
  const SE = { yil: egitimYili(), V: null, sek: 'etkinlik', ac: '', degisti: false, url: {}, ara: '', hedef: '' };
  const SE_TUR = ['Gezi', 'Yarışma', 'Tören', 'Belirli gün / hafta', 'Konferans · panel · söyleşi', 'Sergi · fuar · kermes', 'Tiyatro · gösteri · konser', 'Spor · turnuva', 'Sosyal sorumluluk / toplum hizmeti', 'Proje', 'Ziyaret', 'Kampanya', 'Diğer'];
  const SE_KAPSAM = [['okul', 'Okul içinde', 'Okul müdürlüğünün izni yeterlidir (m.13/1).'], ['ilce', 'İlçe içinde', 'Okul müdürlüğünün izni yeterlidir (m.13/1).'],
    ['il', 'İl içinde, ilçe dışında', 'Okul müdürlüğü izin verir; etkinlikten en az 3 gün önce ilçe millî eğitim müdürlüğüne resmî yazıyla bilgi verilir (m.13/1).'],
    ['ildisi', 'İl dışında', 'Mülki idare amirinin (kaymakamlık) izni gerekir; en az 3 gün önce millî eğitim müdürlüğüne bilgi verilir (m.13/1).'], ['yurtdisi', 'Yurt dışında', 'Valilik izni gerekir (m.13/1).']];
  const SE_KULUP_ONERI = ['Afetlere Hazırlık', 'Bilim, Fen ve Teknoloji', 'Bilişim ve İnternet', 'Çevre Koruma', 'Değerler Eğitimi', 'Demokrasi, İnsan Hakları ve Yurttaşlık', 'Engellilerle Dayanışma', 'Felsefe', 'Gezi, Tanıtma ve Turizm', 'Girişimcilik',
    'Halk Oyunları', 'Hayvanları Sevme ve Koruma', 'İzcilik', 'Kültür ve Edebiyat', 'Kütüphanecilik', 'Medya ve İletişim', 'Münazara', 'Müzik', 'Resim', 'Sağlık, Temizlik ve Beslenme', 'Satranç', 'Sivil Savunma', 'Sosyal Dayanışma ve Yardımlaşma', 'Spor', 'Tiyatro', 'Trafik Güvenliği ve İlkyardım', 'Yeşilay'];
  const seBos = () => ({ kurul: { baskan: '', ogretmen: ['', '', ''], ogrenci: ['', ''], veli: '' }, kulupler: [], etkinlikler: [] });
  const seOgr = no => OGR.find(o => String(o.no) === String(no));
  const seOgrAd = no => { const o = seOgr(no); return o ? `${o.ad} (${o.sinif})` : `${no} (listede yok)`; };
  const seHedef = h => { const [t, id] = String(h).split(':'); return t === 'k' ? SE.V.kulupler.find(k => k.id === id) : SE.V.etkinlikler.find(e => e.id === id); };
  async function sosyal() {
    try { SE.V = (await oku('sosyal:' + SE.yil)) || seBos(); } catch (e) { kok.innerHTML = bas('Sosyal Etkinlikler') + `<div class="kart">${kurulumHata(e)}</div>`; return; }
    SE.V = Object.assign(seBos(), SE.V); SE.degisti = false; seCiz();
  }
  async function seKaydet(sessiz) { try { await yaz('sosyal:' + SE.yil, SE.V); SE.degisti = false; if (!sessiz) bilgi('Kaydedildi.', 'yesil'); } catch (e) { bilgi('Kaydedilemedi: ' + C.hataYaz(e), 'kirmizi'); } }
  function seCiz() {
    const V = SE.V, uyeli = new Set(V.kulupler.flatMap(k => k.uyeler.map(String))), kulupsuz = OGR.filter(o => !uyeli.has(String(o.no))).length;
    const sek = [['etkinlik', `Etkinlikler (${V.etkinlikler.length})`], ['kulup', `Kulüpler (${V.kulupler.length})`], ['ogrenci', 'Öğrenci durumu'], ['kurul', 'Sosyal Etkinlikler Kurulu']];
    kok.innerHTML = bas('Sosyal Etkinlikler', `${esc(SE.yil)} · kulüpler, etkinlikler, fotoğraflar ve belgeler · yalnız idare görür`, `<button class="birincil" data-sex="kaydet">Kaydet</button>`) +
      `<div class="id-say"><div><b>${V.etkinlikler.length}</b><span>etkinlik</span></div><div><b>${V.kulupler.length}</b><span>kulüp</span></div><div><b>${new Set(V.etkinlikler.flatMap(e => e.ogrenciler.map(String))).size}</b><span>etkinliğe katılan öğrenci</span></div><div><b style="color:${kulupsuz ? '#ff9a3a' : '#3ef08a'}">${kulupsuz}</b><span>kulübü olmayan öğrenci</span></div></div>
      <div class="id-adimlar">${sek.map(([k, ad]) => `<button data-sesek="${k}" style="${SE.sek === k ? 'border-color:var(--neon);color:#fff' : ''}">${ad}</button>`).join('')}</div><div id="idBilgi" class="id-bilgi"></div>` +
      ({ etkinlik: seEtkinlikler, kulup: seKulupler, ogrenci: seOgrenciDurum, kurul: seKurul }[SE.sek])();
    seFotoYukle();
  }
  // ---- öğrenci / öğretmen ekleme (tek tek, sınıf sınıf, yapıştırarak, Excel ile) ----
  function seEkleAlani(h, X) {
    const sinif = [...new Set(OGR.map(o => o.sinif))].sort(sinifSira);
    return `<span class="id-et">Öğrenci ekle</span><div class="id-satir"><input data-seara="${h}" placeholder="Ad ya da okul no yazın…" value="${SE.hedef === h ? esc(SE.ara) : ''}">
        <select data-sesinifsec="${h}"><option value="">Sınıfın tamamı…</option>${sinif.map(s => `<option>${esc(s)}</option>`).join('')}</select>
        <button class="ikincil id-mini" data-seyapistir="${h}">Liste yapıştır</button><label class="ikincil id-mini" style="cursor:pointer">Excel / PDF'ten<input type="file" data-selist="${h}" accept=".xlsx,.xls,.csv,.txt,.pdf,.docx" hidden></label></div>
      <div class="id-ogr" id="seSonuc" style="margin-top:6px;max-height:180px">${SE.hedef === h ? seSonuclar(h) : ''}</div>`;
  }
  function seSonuclar(h) {
    const q = norm(SE.ara); if (!q) return ''; const X = seHedef(h), var_ = new Set((X.ogrenciler || X.uyeler).map(String));
    return OGR.filter(o => norm(o.ad).includes(q) || String(o.no).startsWith(q)).slice(0, 40).map(o => `<button data-seogrekle="${h}|${esc(o.no)}" class="${var_.has(String(o.no)) ? 'secili' : ''}"><b>${esc(o.no)}</b>${esc(o.ad)} · ${esc(o.sinif)}</button>`).join('') || '<span class="soluk kucuk">Eşleşen öğrenci yok.</span>';
  }
  function seListeyeEkle(h, nolar) { const X = seHedef(h); if (!X) return 0; const L = X.ogrenciler || X.uyeler, v = new Set(L.map(String)); let n = 0; nolar.forEach(no => { if (!v.has(String(no))) { L.push(String(no)); v.add(String(no)); n++; } }); if (n) SE.degisti = true; return n; }
  function seMetindenOgr(satirlar) {   // satırlardan okul no ya da ad soyad
    const bul = new Set(), bulunamayan = [];
    for (const r of satirlar) { const hucre = (Array.isArray(r) ? r : [r]).map(x => String(x ?? '').trim()).filter(Boolean); if (!hucre.length) continue;
      let o = null; for (const c of hucre) { if (/^\d{1,6}$/.test(c)) o = seOgr(c); if (o) break; }
      if (!o) { const tum = norm(hucre.join(' ')); o = OGR.find(x => { const a = norm(x.ad); return a.split(' ').length >= 2 && tum.includes(a); }); }
      if (o) bul.add(String(o.no)); else if (hucre.join(' ').length > 3 && !/^(s[ıi]ra|no|ad|ad[ıi] soyad[ıi]|s[ıi]n[ıi]f)/i.test(hucre[0])) bulunamayan.push(hucre.join(' ').slice(0, 40)); }
    return { nolar: [...bul], bulunamayan };
  }
  function seOgretmenAlani(h, L, et) {
    const T = ogretmenler();
    return `<span class="id-et">${et}</span><div class="id-uyeler">${L.map((a, i) => `<span class="id-uye">${esc(C.baslik(a))}<button data-seogrtsil="${h}|${i}" aria-label="Çıkar">✕</button></span>`).join('') || '<span class="soluk kucuk">Henüz yok.</span>'}</div>
      <div class="id-satir" style="margin-top:6px"><input list="seOgrtL" data-seogrtgir="${h}" placeholder="Öğretmen adı (listeden ya da yazarak)"><button class="ikincil id-mini" data-seogrtekle="${h}">Ekle</button><button class="ikincil id-mini" data-seogrttoplu="${h}">Birden çok ekle</button></div>
      <datalist id="seOgrtL">${T.map(o => `<option value="${esc(o.ad)}">${esc(o.brans)}</option>`).join('')}</datalist>`;
  }
  // ---- etkinlikler ----
  function seEtkinlikler() {
    const L = SE.V.etkinlikler.slice().sort((a, b) => String(b.tarih).localeCompare(String(a.tarih)));
    return `<div class="kart"><div class="id-satir dg-es"><b style="font-size:15px;flex:1">Etkinlik ekle</b><button class="birincil" data-sex="etkinlikYeni">+ Yeni etkinlik</button>${L.length ? '<button class="ikincil" data-sex="yillik">Yıllık etkinlik raporu</button><button class="ikincil" data-sex="excelE">Excel</button>' : ''}</div>
      <div class="soluk kucuk" style="margin-top:6px">Her etkinliğe öğretmen, öğrenci (tek tek, sınıf sınıf, liste yapıştırarak ya da Excel'den) ve fotoğraf eklenebilir. Katılım, başarı, teşekkür belgeleri ve gezide veli izin belgeleri buradan yazdırılır.</div></div>
      ${L.map(seEtkinlikKart).join('') || '<div class="kart soluk">Henüz etkinlik yok.</div>'}`;
  }
  function seIzinNotu(e) {
    const k = SE_KAPSAM.find(x => x[0] === e.kapsam) || SE_KAPSAM[0], n = e.ogrenciler.length, gerek = Math.max(1, Math.ceil(n / 40)), ogrt = e.ogretmenler.filter(a => a !== e.kafile).length + (e.kafile ? 1 : 0);
    let s = `<b>İzin:</b> ${esc(k[2])}`;
    if (e.tur === 'Gezi') s += `<br><b>Gezi (m.10):</b> 1 kafile başkanı ve her 40 öğrenciye en az 1, en çok 2 öğretmen. ${n} öğrenci için en az ${gerek} öğretmen + kafile başkanı gerekir; şu an ${ogrt} öğretmen ${ogrt >= gerek + 1 ? '<span class="yesil">✓</span>' : '<span class="turuncu">eksik</span>'}. Her öğrenciden Veli İzin Belgesi (EK-5) alınır; sigortalı ve güvenli araç kullanılır.`;
    if (e.kapsam !== 'okul' && e.tur !== 'Gezi') s += `<br>Okul dışına çıkılıyorsa her öğrenciden Veli İzin Belgesi alınması önerilir.`;
    return `<div class="id-uyari" style="border-color:rgba(34,232,255,.45);background:rgba(34,232,255,.06)">${s}</div>`;
  }
  function seEtkinlikKart(e) {
    const ac = SE.ac === e.id, kl = SE.V.kulupler.find(k => k.id === e.kulup);
    const ust = `<button data-seac="${esc(e.id)}" style="all:unset;cursor:pointer;display:flex;gap:10px;align-items:center;width:100%;flex-wrap:wrap"><b style="font-size:15px">${esc(e.ad || 'Adsız etkinlik')}</b><span class="soluk">${esc(tGos(e.tarih))} · ${esc(e.tur)}${kl ? ' · ' + esc(kl.ad) : ''}</span><span class="soluk kucuk" style="margin-left:auto">${e.ogrenciler.length} öğrenci · ${e.ogretmenler.length} öğretmen · ${e.foto.length} fotoğraf</span></button>`;
    if (!ac) return `<div class="kart">${ust}</div>`;
    const h = 'e:' + e.id, alan = (a, et, tip) => `<label>${et}<input ${tip ? `type="${tip}"` : ''} data-sealan="${h}|${a}" value="${esc(e[a] || '')}"></label>`;
    return `<div class="kart" style="border-color:rgba(34,232,255,.45)">${ust}
      <div class="id-form" style="margin-top:12px">${alan('ad', 'Etkinliğin adı')}${alan('tarih', 'Tarih', 'date')}${alan('bitis', 'Bitiş (birden çok gün ise)', 'date')}
        <label>Türü<select data-sealan="${h}|tur">${SE_TUR.map(t => `<option ${t === e.tur ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
        <label>Düzenleyen kulüp<select data-sealan="${h}|kulup"><option value="">— Okul / kulüpsüz —</option>${SE.V.kulupler.map(k => `<option value="${esc(k.id)}" ${k.id === e.kulup ? 'selected' : ''}>${esc(k.ad)}</option>`).join('')}</select></label>
        <label>Nerede<select data-sealan="${h}|kapsam">${SE_KAPSAM.map(([k, ad]) => `<option value="${k}" ${k === e.kapsam ? 'selected' : ''}>${esc(ad)}</option>`).join('')}</select></label>
        ${alan('yer', 'Yer / adres')}${e.tur === 'Gezi' ? alan('kafile', 'Kafile başkanı') : ''}
        <label class="genis">Açıklama · yapılanlar<textarea data-sealan="${h}|aciklama" rows="3">${esc(e.aciklama || '')}</textarea></label></div>
      ${seIzinNotu(e)}
      ${seOgretmenAlani(h, e.ogretmenler, `Görevli öğretmenler (${e.ogretmenler.length})`)}
      <span class="id-et">Katılan öğrenciler (${e.ogrenciler.length}) · ★ ile başarı belgesi alacakları işaretleyin</span>
      <div class="id-uyeler" style="max-height:200px;overflow:auto">${e.ogrenciler.map(no => `<span class="id-uye" style="${e.basari.includes(String(no)) ? 'border-color:#ffd24a' : ''}"><button data-sebasari="${h}|${esc(no)}" title="Başarı belgesi" style="color:${e.basari.includes(String(no)) ? '#ffd24a' : '#5c7699'}">★</button>${esc(seOgrAd(no))}<button data-seogrsil="${h}|${esc(no)}" aria-label="Çıkar">✕</button></span>`).join('') || '<span class="soluk kucuk">Henüz öğrenci yok.</span>'}</div>
      ${seEkleAlani(h, e)}
      <span class="id-et">Fotoğraflar (${e.foto.length}) · öğrenci fotoğrafları yalnız idarece görülür; paylaşım için velilerden KVKK onayı alınmalıdır</span>
      <div style="display:flex;flex-wrap:wrap;gap:8px">${e.foto.map((f, i) => `<div style="position:relative"><img data-sefotoyol="${esc(f.yol)}" alt="" style="width:132px;height:96px;object-fit:cover;border-radius:10px;border:1px solid var(--cizgi);background:var(--koyu)"><button data-sefotosil="${h}|${i}" style="position:absolute;top:4px;right:4px;background:rgba(0,0,0,.6);border:0;color:#fff;border-radius:8px;cursor:pointer">✕</button></div>`).join('')}
        <label class="ikincil" style="cursor:pointer;width:132px;height:96px;display:grid;place-items:center;border-radius:10px;border:1.5px dashed var(--cizgi);text-align:center">+ Fotoğraf ekle<input type="file" data-sefoto="${h}" accept="image/*" multiple hidden></label></div>
      <div class="dugmeler dg-2" style="justify-content:flex-start;margin:12px 0 0;flex-wrap:wrap"><button class="birincil" data-sex="kaydet">Kaydet</button><button class="ikincil" data-serapor="${esc(e.id)}">Etkinlik raporu (fotoğraflı)</button>
        <button class="ikincil" data-sebelge="${esc(e.id)}|katilim">Katılım belgeleri</button><button class="ikincil" data-sebelge="${esc(e.id)}|basari">Başarı belgeleri (${e.basari.length})</button><button class="ikincil" data-sebelge="${esc(e.id)}|tesekkur">Öğretmenlere teşekkür belgesi</button>
        ${e.tur === 'Gezi' || e.kapsam !== 'okul' ? `<button class="ikincil" data-sebelge="${esc(e.id)}|veli">Veli izin belgeleri</button><button class="ikincil" data-sebelge="${esc(e.id)}|liste">Katılımcı listesi</button>` : `<button class="ikincil" data-sebelge="${esc(e.id)}|liste">Katılımcı listesi</button>`}
        <button class="bag" style="color:var(--kirmizi);margin-left:auto" data-sesil="${h}">Etkinliği sil</button></div></div>`;
  }
  // ---- kulüpler ----
  function seKulupler() {
    const L = SE.V.kulupler, var_ = new Set(L.map(k => norm(k.ad)));
    return `<div class="kart"><b style="font-size:15px">Kulüp ekle</b><div class="soluk kucuk" style="margin:4px 0 8px">Her öğrencinin en az bir kulübe üye olması zorunludur (m.8/4). Kulübün danışman öğretmenini, öğrenci temsilcisini ve üyelerini girin. Üyeler sınıf sınıf ya da Excel listesiyle toplu eklenebilir.</div>
      <div class="id-satir"><input id="seKulupAd" list="seKulupL" placeholder="Kulübün adı"><button class="birincil" data-sex="kulupYeni">Ekle</button></div><datalist id="seKulupL">${SE_KULUP_ONERI.filter(a => !var_.has(norm(a))).map(a => `<option value="${esc(a)} Kulübü">`).join('')}</datalist>
      ${L.length ? '<div class="dugmeler" style="justify-content:flex-start;margin:10px 0 0"><button class="ikincil" data-sex="kulupListe">Kulüp listesi yazdır</button><button class="ikincil" data-sex="excelK">e-Okul için Excel (kulüp üyeleri)</button></div>' : ''}</div>
      ${L.map(k => { const ac = SE.ac === k.id, h = 'k:' + k.id;
        const ust = `<button data-seac="${esc(k.id)}" style="all:unset;cursor:pointer;display:flex;gap:10px;align-items:center;width:100%;flex-wrap:wrap"><b style="font-size:15px">${esc(k.ad)}</b><span class="soluk">${k.danisman.length ? esc(k.danisman.map(a => C.baslik(a)).join(', ')) : 'danışman yok'}</span><span class="soluk kucuk" style="margin-left:auto">${k.uyeler.length} üye · ${SE.V.etkinlikler.filter(e => e.kulup === k.id).length} etkinlik</span></button>`;
        if (!ac) return `<div class="kart">${ust}</div>`;
        return `<div class="kart" style="border-color:rgba(34,232,255,.45)">${ust}<div class="id-form" style="margin-top:10px"><label>Kulübün adı<input data-sealan="${h}|ad" value="${esc(k.ad)}"></label>
            <label>Öğrenci temsilcisi<select data-sealan="${h}|temsilci"><option value="">—</option>${k.uyeler.map(no => `<option value="${esc(no)}" ${String(no) === String(k.temsilci) ? 'selected' : ''}>${esc(seOgrAd(no))}</option>`).join('')}</select></label></div>
          ${seOgretmenAlani(h, k.danisman, 'Danışman öğretmen(ler)')}
          <span class="id-et">Üyeler (${k.uyeler.length})</span><div class="id-uyeler" style="max-height:220px;overflow:auto">${k.uyeler.map(no => `<span class="id-uye">${esc(seOgrAd(no))}<button data-seogrsil="${h}|${esc(no)}" aria-label="Çıkar">✕</button></span>`).join('') || '<span class="soluk kucuk">Henüz üye yok.</span>'}</div>
          ${seEkleAlani(h, k)}
          <div class="dugmeler" style="justify-content:flex-start;margin:12px 0 0;flex-wrap:wrap"><button class="birincil" data-sex="kaydet">Kaydet</button><button class="ikincil" data-sekulupyaz="${esc(k.id)}">Üye listesi yazdır</button><button class="bag" style="color:var(--kirmizi);margin-left:auto" data-sesil="${h}">Kulübü sil</button></div></div>`; }).join('')}`;
  }
  // ---- öğrenci durumu ----
  function seOgrenciDurum() {
    const K = new Map(), E = new Map(); SE.V.kulupler.forEach(k => k.uyeler.forEach(no => (K.get(String(no)) || K.set(String(no), []).get(String(no))).push(k.ad)));
    SE.V.etkinlikler.forEach(e => e.ogrenciler.forEach(no => E.set(String(no), (E.get(String(no)) || 0) + 1)));
    const sinif = [...new Set(OGR.map(o => o.sinif))].sort(sinifSira), kulupsuz = OGR.filter(o => !K.has(String(o.no)));
    return `<div class="kart"><b>Sınıflara göre</b><div class="id-kaydir"><table class="ds-tablo" style="margin-top:8px"><tr><th>Sınıf</th><th>Öğrenci</th><th>Kulübü olan</th><th>Kulübü olmayan</th><th>Etkinliğe katılan</th></tr>
      ${sinif.map(s => { const O = OGR.filter(o => o.sinif === s), k = O.filter(o => K.has(String(o.no))).length; return `<tr><td>${esc(s)}</td><td>${O.length}</td><td>${k}</td><td style="color:${O.length - k ? '#ff9a3a' : '#3ef08a'}">${O.length - k}</td><td>${O.filter(o => E.has(String(o.no))).length}</td></tr>`; }).join('')}</table></div></div>
      <div class="kart"><div class="id-satir"><b style="flex:1">Kulübü olmayan öğrenciler (${kulupsuz.length})</b>${kulupsuz.length ? '<button class="ikincil id-mini" data-sex="excelKS">Excel</button>' : ''}</div>
      <div class="id-ogr" style="margin-top:8px">${kulupsuz.slice(0, 400).map(o => `<button disabled><b>${esc(o.no)}</b>${esc(o.ad)} · ${esc(o.sinif)}</button>`).join('') || '<span class="yesil">Her öğrenci en az bir kulübe üye.</span>'}</div></div>`;
  }
  // ---- kurul ----
  function seKurul() {
    const K = SE.V.kurul, T = ogretmenler(), inp = (a, i, ph) => `<input list="seOgrtL" data-sekurul="${a}${i === undefined ? '' : '|' + i}" value="${esc(i === undefined ? K[a] : K[a][i])}" placeholder="${ph}">`;
    return `<div class="kart"><b style="font-size:15px">Sosyal Etkinlikler Kurulu (m.6)</b><div class="soluk kucuk" style="margin:4px 0 10px">Müdür ya da görevlendireceği müdür yardımcısının başkanlığında; müdürün belirlediği 3 danışman öğretmen, kulüp temsilcilerinin aralarından seçtiği 2 öğrenci ve okul-aile birliğinin belirlediği 1 veliden oluşur. Kurul eylülde yıllık çalışma planını hazırlar, başarı belgesi alacak öğrencileri belirleyip müdür onayına sunar.</div>
      <div class="id-form"><label>Başkan (müdür / müdür yardımcısı)${inp('baskan', undefined, 'Ad soyad')}</label>${[0, 1, 2].map(i => `<label>Öğretmen üye ${i + 1}${inp('ogretmen', i, 'Danışman öğretmen')}</label>`).join('')}
        ${[0, 1].map(i => `<label>Öğrenci üye ${i + 1}<select data-sekurul="ogrenci|${i}"><option value="">—</option>${SE.V.kulupler.filter(k => k.temsilci).map(k => `<option value="${esc(k.temsilci)}" ${String(k.temsilci) === String(K.ogrenci[i]) ? 'selected' : ''}>${esc(seOgrAd(k.temsilci))} · ${esc(k.ad)} temsilcisi</option>`).join('')}</select></label>`).join('')}
        <label>Veli üye${inp('veli', undefined, 'Okul-aile birliğinin belirlediği veli')}</label></div>
      <datalist id="seOgrtL">${T.map(o => `<option value="${esc(o.ad)}">`).join('')}</datalist>
      <div class="dugmeler" style="justify-content:flex-start;margin:12px 0 0"><button class="birincil" data-sex="kaydet">Kaydet</button><button class="ikincil" data-sex="kurulYaz">Kurul listesini yazdır</button></div></div>`;
  }
  // ---- fotoğraflar (özel depo, imzalı bağlantıyla görünür) ----
  async function seUrller(yollar) {
    const eksik = yollar.filter(y => !SE.url[y]); if (eksik.length) { const { data, error } = await C.sb.storage.from('umal-etkinlik').createSignedUrls(eksik, 3600); if (!error) (data || []).forEach(d => { if (d.signedUrl) SE.url[d.path] = d.signedUrl; }); }
    return yollar.map(y => SE.url[y] || '');
  }
  async function seFotoYukle() { const I = [...kok.querySelectorAll('img[data-sefotoyol]')]; if (!I.length) return; await seUrller(I.map(i => i.dataset.sefotoyol)); I.forEach(i => { if (SE.url[i.dataset.sefotoyol]) i.src = SE.url[i.dataset.sefotoyol]; }); }
  async function seJpeg(f) { const bmp = await createImageBitmap(f), o = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas'); c.width = Math.round(bmp.width * o); c.height = Math.round(bmp.height * o);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height); return new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.85)); }
  async function seDosya(ev) {
    const t = ev.target, d = t.dataset || {};
    if (d.sefoto && t.files.length) { const e = seHedef(d.sefoto), F = [...t.files]; t.value = ''; let n = 0, hata = '';
      bilgi(`${F.length} fotoğraf yükleniyor…`);
      for (const f of F) { try { const j = await seJpeg(f); if (!j) throw new Error('resim okunamadı'); const yol = `${SE.yil}/${e.id}/${crypto.randomUUID ? crypto.randomUUID() : uid()}.jpg`;
          const { error } = await C.sb.storage.from('umal-etkinlik').upload(yol, j, { contentType: 'image/jpeg', upsert: false }); if (error) throw error; e.foto.push({ yol, ad: f.name.slice(0, 80) }); n++; }
        catch (x) { hata = `${f.name}: ${/bucket|not found/i.test(x.message || '') ? 'fotoğraf deposu kurulmamış (Supabase\'de 20261127090000_umal_sosyal_etkinlik.sql çalıştırılmalı)' : (x.message || x)}`; } }
      if (n) { await seKaydet(true); } seCiz(); if (n) bilgi(`${n} fotoğraf eklendi.`, 'yesil'); if (hata) uyar(hata); return; }
    if (d.selist && t.files.length) { const f = t.files[0]; t.value = ''; try { const R = await dosyaSatirlar(f), r = seMetindenOgr(R), n = seListeyeEkle(d.selist, r.nolar); seCiz();
        bilgi(`${f.name}: ${r.nolar.length} öğrenci bulundu, ${n} yeni eklendi.${r.bulunamayan.length ? ` Listede bulunamayan ${r.bulunamayan.length} satır: ${r.bulunamayan.slice(0, 6).join(' · ')}${r.bulunamayan.length > 6 ? ' …' : ''}` : ''} Kaydet'e basmayı unutmayın.`, n ? 'yesil' : ''); }
      catch (e) { uyar(`${f.name}: ${e.message || e}`); } }
  }
  function seGirdi(ev) { const t = ev.target, d = t.dataset;
    if (d.seara) { SE.ara = t.value; SE.hedef = d.seara; const s = kok.querySelector('#seSonuc'); if (s) s.innerHTML = seSonuclar(d.seara); return; }
    if (d.sealan) { const [h, a] = d.sealan.split('|'), X = seHedef(h); if (X) { X[a] = t.value; SE.degisti = true; if (['tur', 'kapsam', 'kulup'].includes(a)) seCiz(); } return; }
    if (d.sekurul) { const [a, i] = d.sekurul.split('|'); if (i === undefined) SE.V.kurul[a] = t.value; else SE.V.kurul[a][+i] = t.value; SE.degisti = true; return; }
    if (d.sesinifsec && t.value) { const n = seListeyeEkle(d.sesinifsec, OGR.filter(o => o.sinif === t.value).map(o => o.no)); seCiz(); bilgi(`${t.value}: ${n} öğrenci eklendi.`, 'yesil'); }
  }
  function seOgrtEkle(h, adlar) { const X = seHedef(h), L = X.ogretmenler || X.danisman, T = ogretmenler(); let n = 0;
    adlar.map(a => a.trim()).filter(Boolean).forEach(a => { const o = T.find(x => norm(x.ad) === norm(a)) || T.find(x => norm(x.ad).includes(norm(a))); const ad = o ? o.ad : a; if (!L.includes(ad)) { L.push(ad); n++; } }); if (n) SE.degisti = true; return n; }
  // ---- belgeler ----
  const seTarihYazi = e => e.bitis && e.bitis !== e.tarih ? `${tGos(e.tarih)} – ${tGos(e.bitis)} tarihleri arasında` : `${tGos(e.tarih)} tarihinde`;
  const seImza = () => `<div class="imz"><div></div><div>${esc(MUDUR)}<br>Okul Müdürü</div></div>`;
  function seBelgeSayfa(baslik, metin) { return `<section class="sy" style="display:flex;flex-direction:column;min-height:250mm">${dyUst()}<div style="flex:1;display:flex;flex-direction:column;justify-content:center;text-align:center;border:1.2mm double #0f2147;padding:14mm;margin-top:8mm"><h1 style="font-size:22pt;margin-bottom:10mm">${baslik}</h1><p style="font-size:13pt;line-height:1.8;text-align:justify">${metin}</p>${seImza()}</div></section>`; }
  function seBelge(e, tur) {
    const kl = SE.V.kulupler.find(k => k.id === e.kulup), ad = `“${esc(e.ad || 'Sosyal etkinlik')}”`, kulup = kl ? ` ${esc(kl.ad)} tarafından düzenlenen` : ' okulumuzca düzenlenen';
    if (tur === 'katilim' || tur === 'basari') { const L = tur === 'katilim' ? e.ogrenciler : e.basari; if (!L.length) { uyar(tur === 'basari' ? 'Önce ★ ile başarı belgesi alacak öğrencileri işaretleyin.' : 'Etkinliğe öğrenci eklenmemiş.'); return null; }
      return dyBelgeKabuk(tur === 'katilim' ? 'Katılım belgeleri' : 'Başarı belgeleri', L.map(no => { const o = seOgr(no) || { ad: no, sinif: '', no };
        return seBelgeSayfa(tur === 'katilim' ? 'SOSYAL ETKİNLİK KATILIM BELGESİ' : 'SOSYAL ETKİNLİK BAŞARI BELGESİ', `Okulumuz ${esc(o.sinif)} sınıfı ${esc(o.no)} numaralı öğrencisi <b>${esc(o.ad)}</b>, ${esc(seTarihYazi(e))}${kulup} ${ad} etkinliğine ${tur === 'katilim' ? 'katılmıştır' : 'katılmış ve gösterdiği üstün gayretle başarılı olmuştur'}. Bu belge, kendisine Eğitim Kurumları Sosyal Etkinlikler Yönetmeliği gereğince ${tur === 'katilim' ? 'katılım' : 'başarısından dolayı'} belgesi olarak verilmiştir.`); }).join(''), false); }
    if (tur === 'tesekkur') { if (!e.ogretmenler.length) { uyar('Etkinliğe öğretmen eklenmemiş.'); return null; }
      return dyBelgeKabuk('Teşekkür belgeleri', e.ogretmenler.map(a => seBelgeSayfa('SOSYAL ETKİNLİK TEŞEKKÜR BELGESİ', `Sayın <b>${esc(C.baslik(a))}</b>, ${esc(seTarihYazi(e))}${kulup} ${ad} etkinliğinin hazırlanması ve yürütülmesinde gösterdiğiniz özveri ve katkılarınızdan dolayı teşekkür ederim.`)).join(''), false); }
    if (tur === 'veli') { if (!e.ogrenciler.length) { uyar('Etkinliğe öğrenci eklenmemiş.'); return null; }
      return dyBelgeKabuk('Veli izin belgeleri', e.ogrenciler.map(no => { const o = seOgr(no) || { ad: no, sinif: '', no };
        return `<section class="sy">${dyUst()}<h1>VELİ İZİN BELGESİ</h1><table><tbody><tr><th style="text-align:left;width:50mm">Öğrencinin adı soyadı</th><td>${esc(o.ad)}</td></tr><tr><th style="text-align:left">Sınıfı / No</th><td>${esc(o.sinif)} / ${esc(o.no)}</td></tr>
          <tr><th style="text-align:left">Etkinlik</th><td>${esc(e.ad)} (${esc(e.tur)})</td></tr><tr><th style="text-align:left">Tarih</th><td>${esc(tGos(e.tarih))}${e.bitis && e.bitis !== e.tarih ? ' – ' + esc(tGos(e.bitis)) : ''}</td></tr><tr><th style="text-align:left">Yer</th><td>${esc(e.yer || '')}</td></tr>
          <tr><th style="text-align:left">Sorumlu öğretmen(ler)</th><td>${esc([e.kafile ? e.kafile + ' (kafile başkanı)' : '', ...e.ogretmenler].filter(Boolean).map(a => C.baslik(a)).join(', '))}</td></tr></tbody></table>
          <p style="font-size:11pt;line-height:1.8;margin-top:8mm">Velisi bulunduğum yukarıda bilgileri yazılı öğrencinin, belirtilen tarihte okul tarafından düzenlenen etkinliğe katılmasına izin veriyorum.</p>
          <table style="margin-top:8mm"><tbody><tr><th style="text-align:left;width:50mm">Velinin adı soyadı</th><td style="height:10mm"></td></tr><tr><th style="text-align:left">Telefonu</th><td style="height:10mm"></td></tr><tr><th style="text-align:left">Tarih / İmza</th><td style="height:16mm"></td></tr></tbody></table></section>`; }).join(''), false); }
    if (tur === 'liste') return dyBelgeKabuk('Katılımcı listesi', `<section class="sy">${dyUst()}<h1>${esc((e.ad || 'ETKİNLİK').toLocaleUpperCase(tr))} · KATILIMCI LİSTESİ</h1><div style="margin-bottom:3mm">${esc(seTarihYazi(e))} · ${esc(e.tur)}${e.yer ? ' · ' + esc(e.yer) : ''}</div>
      <table><thead><tr><th style="width:8mm">#</th><th>Öğretmen</th><th style="width:40mm">Görev</th><th style="width:30mm">İmza</th></tr></thead><tbody>${[...(e.kafile ? [[e.kafile, 'Kafile başkanı']] : []), ...e.ogretmenler.map(a => [a, 'Görevli öğretmen'])].map(([a, g], i) => `<tr><td>${i + 1}</td><td>${esc(C.baslik(a))}</td><td>${g}</td><td></td></tr>`).join('')}</tbody></table>
      <table style="margin-top:4mm"><thead><tr><th style="width:8mm">#</th><th style="width:16mm">No</th><th>Adı soyadı</th><th style="width:18mm">Sınıf</th><th style="width:30mm">Veli izni</th><th style="width:30mm">İmza</th></tr></thead><tbody>${e.ogrenciler.map(seOgr).filter(Boolean).sort((a, b) => sinifSira(a.sinif, b.sinif) || +a.no - +b.no).map((o, i) => `<tr><td>${i + 1}</td><td>${esc(o.no)}</td><td>${esc(o.ad)}</td><td>${esc(o.sinif)}</td><td></td><td></td></tr>`).join('')}</tbody></table>${seImza()}</section>`, false);
    return null;
  }
  async function seRapor(L, baslik) {
    const yollar = L.flatMap(e => e.foto.map(f => f.yol)); await seUrller(yollar);
    return dyBelgeKabuk(baslik, L.map(e => { const kl = SE.V.kulupler.find(k => k.id === e.kulup);
      return `<section class="sy">${dyUst()}<h1>SOSYAL ETKİNLİK RAPORU</h1><table><tbody><tr><th style="text-align:left;width:42mm">Etkinlik</th><td>${esc(e.ad)}</td></tr><tr><th style="text-align:left">Türü</th><td>${esc(e.tur)}${kl ? ' · ' + esc(kl.ad) : ''}</td></tr>
        <tr><th style="text-align:left">Tarih / yer</th><td>${esc(seTarihYazi(e))}${e.yer ? ' · ' + esc(e.yer) : ''}</td></tr><tr><th style="text-align:left">Görevli öğretmenler</th><td>${esc(e.ogretmenler.map(a => C.baslik(a)).join(', ') || '—')}</td></tr>
        <tr><th style="text-align:left">Katılan öğrenci</th><td>${e.ogrenciler.length} öğrenci${(() => { const S = {}; e.ogrenciler.map(seOgr).filter(Boolean).forEach(o => S[o.sinif] = (S[o.sinif] || 0) + 1); const k = Object.keys(S).sort(sinifSira); return k.length ? ' (' + k.map(s => `${s}: ${S[s]}`).join(', ') + ')' : ''; })()}</td></tr></tbody></table>
        ${e.aciklama ? `<p style="font-size:10.5pt;line-height:1.6;white-space:pre-wrap">${esc(e.aciklama)}</p>` : ''}
        ${e.foto.length ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:3mm;margin-top:4mm">${e.foto.slice(0, 8).map(f => SE.url[f.yol] ? `<img src="${esc(SE.url[f.yol])}" style="width:100%;height:62mm;object-fit:cover;border-radius:2mm">` : '').join('')}</div>` : ''}${seImza()}</section>`; }).join(''), false);
  }
  async function seTik(ev) {
    const b = ev.target.closest('button'); if (!b) return false; const d = b.dataset;
    if (d.sesek) { SE.sek = d.sesek; SE.ac = ''; seCiz(); return true; }
    if (d.seac) { SE.ac = SE.ac === d.seac ? '' : d.seac; SE.ara = ''; SE.hedef = ''; seCiz(); return true; }
    if (d.sex === 'kaydet') { await seKaydet(); return true; }
    if (d.sex === 'etkinlikYeni') { const e = { id: uid(), ad: '', tarih: bugun(), bitis: '', tur: 'Belirli gün / hafta', kulup: '', kapsam: 'okul', yer: '', kafile: '', aciklama: '', ogretmenler: [], ogrenciler: [], basari: [], foto: [] };
      SE.V.etkinlikler.push(e); SE.ac = e.id; SE.degisti = true; seCiz(); const i = kok.querySelector(`[data-sealan="e:${e.id}|ad"]`); if (i) i.focus(); return true; }
    if (d.sex === 'kulupYeni') { const a = (kok.querySelector('#seKulupAd') || {}).value || ''; if (!a.trim()) { bilgi('Kulübün adını yazın.', 'kirmizi'); return true; }
      if (SE.V.kulupler.some(k => norm(k.ad) === norm(a))) { bilgi('Bu kulüp zaten var.', 'kirmizi'); return true; }
      const k = { id: uid(), ad: a.trim(), danisman: [], temsilci: '', uyeler: [] }; SE.V.kulupler.push(k); SE.V.kulupler.sort((x, y) => x.ad.localeCompare(y.ad, tr)); SE.ac = k.id; SE.degisti = true; seCiz(); return true; }
    if (d.seogrekle) { const [h, no] = d.seogrekle.split('|'), X = seHedef(h), L = X.ogrenciler || X.uyeler; if (L.map(String).includes(String(no))) { L.splice(L.map(String).indexOf(String(no)), 1); if (X.basari) X.basari = X.basari.filter(x => String(x) !== String(no)); } else L.push(String(no)); SE.degisti = true; seCiz(); const i = kok.querySelector(`[data-seara="${h}"]`); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } return true; }
    if (d.seogrsil) { const [h, no] = d.seogrsil.split('|'), X = seHedef(h); if (X.ogrenciler) { X.ogrenciler = X.ogrenciler.filter(x => String(x) !== no); X.basari = X.basari.filter(x => String(x) !== no); } else { X.uyeler = X.uyeler.filter(x => String(x) !== no); if (String(X.temsilci) === no) X.temsilci = ''; } SE.degisti = true; seCiz(); return true; }
    if (d.sebasari) { const [h, no] = d.sebasari.split('|'), X = seHedef(h); X.basari = X.basari.includes(no) ? X.basari.filter(x => x !== no) : [...X.basari, no]; SE.degisti = true; seCiz(); return true; }
    if (d.seyapistir) { C.pencereAc(`<h2 style="margin-top:0">Öğrenci listesini yapıştırın</h2><div class="soluk kucuk" style="margin-bottom:8px">Her satıra bir öğrenci: okul numarası ya da ad soyad (e-Okul'dan ya da Excel'den kopyalanabilir).</div><textarea id="seYap" rows="12" style="width:100%;box-sizing:border-box"></textarea><div class="dugmeler"><button class="birincil" id="seYapOk">Ekle</button></div>`);
      document.getElementById('seYapOk').onclick = () => { const r = seMetindenOgr(document.getElementById('seYap').value.split(/\r?\n/).map(s => s.split(/\t|;|,/))); C.pencereKapat(); const n = seListeyeEkle(d.seyapistir, r.nolar); seCiz();
        bilgi(`${r.nolar.length} öğrenci bulundu, ${n} yeni eklendi.${r.bulunamayan.length ? ` Bulunamayan: ${r.bulunamayan.slice(0, 8).join(' · ')}` : ''}`, n ? 'yesil' : ''); }; return true; }
    if (d.seogrtekle) { const i = kok.querySelector(`[data-seogrtgir="${d.seogrtekle}"]`); if (!i || !i.value.trim()) return true; seOgrtEkle(d.seogrtekle, [i.value]); seCiz(); return true; }
    if (d.seogrttoplu) { C.pencereAc(`<h2 style="margin-top:0">Öğretmenleri yapıştırın</h2><div class="soluk kucuk" style="margin-bottom:8px">Her satıra bir öğretmen adı. Ders programındaki adlarla eşleştirilir.</div><textarea id="seOgYap" rows="10" style="width:100%;box-sizing:border-box"></textarea><div class="dugmeler"><button class="birincil" id="seOgYapOk">Ekle</button></div>`);
      document.getElementById('seOgYapOk').onclick = () => { const n = seOgrtEkle(d.seogrttoplu, document.getElementById('seOgYap').value.split(/\r?\n|,|;/)); C.pencereKapat(); seCiz(); bilgi(`${n} öğretmen eklendi.`, 'yesil'); }; return true; }
    if (d.seogrtsil) { const [h, i] = d.seogrtsil.split('|'), X = seHedef(h); (X.ogretmenler || X.danisman).splice(+i, 1); SE.degisti = true; seCiz(); return true; }
    if (d.sefotosil) { const [h, i] = d.sefotosil.split('|'), X = seHedef(h), f = X.foto[+i]; if (!f || !await onayla('Bu fotoğraf silinsin mi?')) return true;
      await C.sb.storage.from('umal-etkinlik').remove([f.yol]); X.foto.splice(+i, 1); await seKaydet(true); seCiz(); return true; }
    if (d.sesil) { const X = seHedef(d.sesil); if (!X || !await onayla(`“${X.ad || 'Adsız'}” silinsin mi?${X.foto && X.foto.length ? ' Fotoğrafları da silinir.' : ''}`)) return true;
      if (X.foto && X.foto.length) await C.sb.storage.from('umal-etkinlik').remove(X.foto.map(f => f.yol));
      if (d.sesil.startsWith('k:')) { SE.V.kulupler = SE.V.kulupler.filter(k => k !== X); SE.V.etkinlikler.forEach(e => { if (e.kulup === X.id) e.kulup = ''; }); } else SE.V.etkinlikler = SE.V.etkinlikler.filter(e => e !== X);
      await seKaydet(true); seCiz(); return true; }
    if (d.sebelge) { const [id, tur] = d.sebelge.split('|'), e = SE.V.etkinlikler.find(x => x.id === id), h = seBelge(e, tur); if (h) C.belgeOnizle(h, ({ katilim: 'Katılım belgeleri', basari: 'Başarı belgeleri', tesekkur: 'Teşekkür belgeleri', veli: 'Veli izin belgeleri', liste: 'Katılımcı listesi' }[tur]) + ' · ' + (e.ad || ''), false); return true; }
    if (d.serapor) { const e = SE.V.etkinlikler.find(x => x.id === d.serapor); C.belgeOnizle(await seRapor([e], 'Etkinlik raporu'), 'Etkinlik raporu · ' + (e.ad || ''), false); return true; }
    if (d.sex === 'yillik') { const L = SE.V.etkinlikler.slice().sort((a, b) => String(a.tarih).localeCompare(String(b.tarih))); C.belgeOnizle(await seRapor(L, 'Yıllık sosyal etkinlik raporu'), 'Sosyal etkinlikler ' + SE.yil, false); return true; }
    if (d.sex === 'excelE') { indir('Sosyal_Etkinlikler_' + SE.yil, [['Tarih', 'Etkinlik', 'Tür', 'Kulüp', 'Yer', 'Öğretmenler', 'Öğrenci sayısı', 'Fotoğraf'], ...SE.V.etkinlikler.slice().sort((a, b) => String(a.tarih).localeCompare(String(b.tarih))).map(e => [tGos(e.tarih), e.ad, e.tur, (SE.V.kulupler.find(k => k.id === e.kulup) || {}).ad || '', e.yer, e.ogretmenler.join(', '), e.ogrenciler.length, e.foto.length])]); return true; }
    if (d.sex === 'excelK') { indir('Kulup_Uyeleri_' + SE.yil, [['Okul No', 'Adı Soyadı', 'Sınıf', 'Kulüp', 'Danışman', 'Temsilci'], ...SE.V.kulupler.flatMap(k => k.uyeler.map(no => { const o = seOgr(no) || { no, ad: '', sinif: '' }; return [o.no, o.ad, o.sinif, k.ad, k.danisman.join(', '), String(k.temsilci) === String(no) ? 'Evet' : '']; }))]); return true; }
    if (d.sex === 'excelKS') { const uy = new Set(SE.V.kulupler.flatMap(k => k.uyeler.map(String))); indir('Kulubu_Olmayanlar_' + SE.yil, [['Okul No', 'Adı Soyadı', 'Sınıf'], ...OGR.filter(o => !uy.has(String(o.no))).sort((a, b) => sinifSira(a.sinif, b.sinif) || +a.no - +b.no).map(o => [o.no, o.ad, o.sinif])]); return true; }
    if (d.sekulupyaz || d.sex === 'kulupListe') { const L = d.sekulupyaz ? SE.V.kulupler.filter(k => k.id === d.sekulupyaz) : SE.V.kulupler;
      C.belgeOnizle(dyBelgeKabuk('Kulüp listesi', L.map(k => `<section class="sy">${dyUst()}<h1>${esc(k.ad.toLocaleUpperCase(tr))} · ÜYE LİSTESİ</h1><div style="margin-bottom:3mm">Danışman öğretmen: <b>${esc(k.danisman.map(a => C.baslik(a)).join(', ') || '—')}</b> · Öğrenci temsilcisi: <b>${esc(k.temsilci ? seOgrAd(k.temsilci) : '—')}</b></div>
        <table><thead><tr><th style="width:8mm">#</th><th style="width:16mm">No</th><th>Adı soyadı</th><th style="width:18mm">Sınıf</th></tr></thead><tbody>${k.uyeler.map(seOgr).filter(Boolean).sort((a, b) => sinifSira(a.sinif, b.sinif) || +a.no - +b.no).map((o, i) => `<tr><td>${i + 1}</td><td>${esc(o.no)}</td><td>${esc(o.ad)}</td><td>${esc(o.sinif)}</td></tr>`).join('')}</tbody></table>
        <div class="imz"><div>${esc(k.danisman.map(a => C.baslik(a)).join(', '))}<br>Danışman Öğretmen</div><div>${esc(MUDUR)}<br>Okul Müdürü</div></div></section>`).join(''), false), 'Kulüp listesi', false); return true; }
    if (d.sex === 'kurulYaz') { const K = SE.V.kurul, R = [['Başkan', K.baskan], ...K.ogretmen.map(a => ['Öğretmen üye', a]), ...K.ogrenci.map(no => ['Öğrenci üye', no ? seOgrAd(no) : '']), ['Veli üye', K.veli]];
      C.belgeOnizle(dyBelgeKabuk('Sosyal Etkinlikler Kurulu', `<section class="sy">${dyUst()}<h1>SOSYAL ETKİNLİKLER KURULU</h1><table><thead><tr><th style="width:8mm">#</th><th style="width:40mm">Görevi</th><th>Adı soyadı</th><th style="width:34mm">İmza</th></tr></thead><tbody>${R.map(([g, a], i) => `<tr><td>${i + 1}</td><td>${g}</td><td>${esc(a || '')}</td><td style="height:9mm"></td></tr>`).join('')}</tbody></table>
        <p style="margin-top:5mm;font-size:9.5pt">Eğitim Kurumları Sosyal Etkinlikler Yönetmeliği m.6 gereğince oluşturulmuştur.</p>${seImza()}</section>`, false), 'Sosyal Etkinlikler Kurulu', false); return true; }
    return false;
  }

  // ================================================================ 16) OKUL TURNUVASI (27 Kasım 2026)
  // Satranç / mangala; bütün okul tek turnuva: kayıt → İsviçre usulü lig (kimse elenmez) → en iyi 16 ile eleme → şampiyon.
  // Veri ve eşleştirme sunucuda (SQL 20261127100000_umal_turnuva.sql); burada idare turnuvayı açar, turları başlatır, tabloyu izler, belgeleri basar.
  const TR = { V: null, gecmis: [] };
  const trRpc = async (ad, p) => { const { data, error } = await C.sb.rpc(ad, p || {}); if (error) throw error; return data; };
  const trYerel = d => { const z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}`; };
  const trVarsayilanBitis = () => { const d = new Date(); if (d.getHours() >= 21) d.setDate(d.getDate() + 1); d.setHours(23, 59, 0, 0); return trYerel(d); };
  const trZaman = t => t ? new Date(t).toLocaleString(tr, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—';
  const TR_OYUN = { satranc: 'Satranç', mangala: 'Mangala' };
  async function turnuva() {
    try { const r = await trRpc('umal_turnuva_yonetim', { p_id: null }); if (!r.ok) throw new Error(r.hata); TR.V = r.turnuva; TR.gecmis = r.gecmis || []; }
    catch (e) { kok.innerHTML = bas('Okul Turnuvası') + `<div class="kart"><b>Turnuva sistemi henüz kurulmamış.</b><div class="soluk" style="margin-top:6px">Supabase → SQL Editor'de <code>20261127100000_umal_turnuva.sql</code> dosyasını bir kez çalıştırın, sonra bu sayfayı yenileyin.</div><div class="soluk kucuk" style="margin-top:6px">${esc(e.message || e)}</div></div>`; return; }
    trCiz();
  }
  function trCiz() {
    const t = TR.V;
    if (!t || t.durum === 'iptal' || t.durum === 'bitti' && TR.goster === false) {
      kok.innerHTML = bas('Okul Turnuvası', 'satranç ve mangala · bütün okul tek turnuva', t && t.durum === 'bitti' ? '<button class="ikincil" data-trx="sonGoster">Son turnuvanın sonuçları</button>' : '') +
        `<div class="kart"><b style="font-size:15px">Yeni turnuva aç</b><div class="soluk kucuk" style="margin:4px 0 10px">Öğrenciler Atlas → Oyunlar'dan kayıt olur. Kayıttan sonra İsviçre usulü lig oynanır: kimse elenmez, her turda benzer puanlılar eşleşir. Ligin en iyileri elemeye kalır, final oynanır. Her tur bir gün açıktır; süre dolunca bitmemiş maçta sırası gelen kaybeder.</div>
        <div class="id-form"><label>Turnuvanın adı<input id="trAd" value="Okul Satranç Turnuvası"></label><label>Oyun<select id="trOyun"><option value="satranc">Satranç</option><option value="mangala">Mangala</option></select></label>
          <label>Lig tur sayısı<select id="trLig">${[3, 4, 5, 6, 7].map(n => `<option ${n === 5 ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label>Elemeye kalan<select id="trEleme">${[4, 8, 16, 32].map(n => `<option ${n === 16 ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
          <label>Son kayıt (isteğe bağlı)<input id="trKayit" type="datetime-local"></label><label>Aynı anda en çok oynayan<input id="trSinir" type="number" min="10" max="190" value="150"></label>
          <label class="genis">Ödül<input id="trOdul" value="Birinciye 500 TL, ikinciye 300 TL, üçüncüye 200 TL"></label></div>
        <div class="dugmeler" style="justify-content:flex-start;margin:12px 0 0"><button class="birincil" data-trx="olustur">Turnuvayı aç (kayıt başlar)</button></div><div id="idBilgi" class="id-bilgi"></div></div>
        ${TR.gecmis.length ? `<div class="kart"><b>Geçmiş turnuvalar</b>${TR.gecmis.map(g => `<div class="soluk" style="margin-top:6px">${esc(g.ad)} · ${esc(tGos(String(g.olusturma).slice(0, 10)))} · ${esc({ kayit: 'kayıtta', lig: 'lig', eleme: 'eleme', bitti: 'bitti', iptal: 'iptal edildi' }[g.durum] || g.durum)}</div>`).join('')}</div>` : ''}`;
      return;
    }
    const E = (t.maclar || []).filter(m => m.asama === 'eleme'), buTur = (t.maclar || []).filter(m => m.tur === t.aktif_tur), acik = buTur.filter(m => m.b && !m.sonuc).length;
    const kisi = k => k ? `${esc(k.ad)} <span class="soluk">${esc(k.sinif || '')}</span>` : '<span class="soluk">rakipsiz (bay)</span>';
    const durumYazi = { kayit: 'Kayıt sürüyor', lig: `Lig · ${t.aktif_tur}/${t.lig_tur}. tur`, eleme: `Eleme · ${buTur.length === 1 ? 'final' : buTur.length === 2 ? 'yarı final' : buTur.length === 4 ? 'çeyrek final' : 'son ' + buTur.length * 2}`, bitti: 'Bitti' }[t.durum];
    const sonraki = t.durum === 'kayit' ? '1. turu başlat' : t.durum === 'lig' && t.aktif_tur < t.lig_tur ? `${t.aktif_tur + 1}. turu başlat` : t.durum === 'lig' ? 'Elemeye geç' : buTur.length <= 1 ? 'Turnuvayı bitir' : 'Sonraki eleme turunu başlat';
    kok.innerHTML = bas('Okul Turnuvası', `${esc(t.ad)} · ${esc(TR_OYUN[t.tur])}${t.odul ? ' · ' + esc(t.odul) : ''}`, `<button class="ikincil" data-trx="yenile">Yenile</button>`) +
      `<div class="id-say"><div><b>${t.kayitli}</b><span>katılımcı</span></div><div><b style="font-size:17px">${esc(durumYazi)}</b><span>${t.tur_bitis ? 'tur ' + esc(trZaman(t.tur_bitis)) + "'e kadar" : t.kayit_bitis ? 'son kayıt ' + esc(trZaman(t.kayit_bitis)) : 'durum'}</span></div>${t.durum !== 'kayit' && t.durum !== 'bitti' ? `<div><b>${buTur.filter(m => m.sonuc).length}/${buTur.length}</b><span>bu turda biten maç</span></div><div><b>${t.oynayan}/${t.sinir}</b><span>şu an oynayan</span></div>` : ''}</div>
      ${t.durum !== 'bitti' ? `<div class="kart"><div class="id-satir"><b style="flex:1">${esc(sonraki)}</b>${sonraki !== 'Turnuvayı bitir' ? `<label class="soluk kucuk" style="display:flex;gap:6px;align-items:center">Bu tur şu zamana kadar açık<input id="trBitis" type="datetime-local" value="${trVarsayilanBitis()}"></label>` : ''}<button class="birincil" data-trx="ilerle">${esc(sonraki)}</button>${acik ? `<button class="ikincil" data-trx="zorla">Bitmemiş ${acik} maçı kapatıp ilerle</button>` : ''}</div>
        <div class="soluk kucuk" style="margin-top:6px">${t.durum === 'kayit' ? 'Kayıtlar Atlas → Oyunlar → Turnuva kartından yapılır. Tanıtım için öğrencilere bu kartı gösterin.' : 'Süre dolunca bitmemiş maçlar kendiliğinden kapanır (sırası gelen kaybeder). Elemede beraberlik olursa renkler değişerek yeniden oynanır.'}</div><div id="idBilgi" class="id-bilgi"></div></div>` : `<div class="kart"><b style="font-size:16px">Şampiyon: ${esc(t.sampiyon ? t.sampiyon.ad + ' · ' + t.sampiyon.sinif : '—')}</b><div class="dugmeler" style="justify-content:flex-start;margin:10px 0 0"><button class="birincil" data-trx="belge">Başarı belgelerini yazdır</button><button class="ikincil" data-trx="yeni">Yeni turnuva aç</button></div><div id="idBilgi" class="id-bilgi"></div></div>`}
      ${E.length ? `<div class="kart"><b>Eleme tablosu</b><div style="display:flex;gap:12px;overflow-x:auto;margin-top:8px">${[...new Set(E.map(m => m.tur))].sort((a, b) => a - b).map(tu => `<div style="min-width:200px;display:flex;flex-direction:column;justify-content:space-around;gap:8px">${E.filter(m => m.tur === tu).map(m => `<div style="background:var(--koyu);border:1px solid var(--cizgi);border-radius:10px;padding:6px 9px;font-size:13px"><div style="${m.sonuc === 'a' ? 'color:#3ef08a;font-weight:700' : ''}">${kisi(m.a)}</div><div style="${m.sonuc === 'b' ? 'color:#3ef08a;font-weight:700' : ''}">${kisi(m.b)}</div>${!m.sonuc ? `<div class="soluk kucuk">${m.odurum === 'suruyor' ? 'sürüyor · ' + m.hamle + ' hamle' : ''}</div>` : ''}</div>`).join('')}</div>`).join('')}</div></div>` : ''}
      ${t.durum === 'lig' && buTur.length ? `<div class="kart"><b>${t.aktif_tur}. tur maçları</b><div class="id-kaydir"><table class="ds-tablo" style="margin-top:6px"><tr><th>Masa</th><th>Oyuncu</th><th>Rakip</th><th>Durum</th></tr>${buTur.map(m => `<tr><td>${m.b ? m.masa : '—'}</td><td>${kisi(m.a)}</td><td>${kisi(m.b)}</td><td>${!m.b ? 'bay · 1 puan' : m.sonuc ? (m.sonuc === 'berabere' ? 'berabere' : (m.sonuc === 'a' ? esc(m.a.ad) : esc(m.b.ad)) + ' kazandı') : m.odurum === 'suruyor' ? `sürüyor · ${m.hamle} hamle` : '—'}</td></tr>`).join('')}</table></div></div>` : ''}
      <div class="kart"><div class="id-satir"><b style="flex:1">${t.durum === 'kayit' ? 'Kayıt olanlar' : 'Lig sıralaması'} (${(t.tablo || []).length})</b>${(t.tablo || []).length ? '<button class="ikincil id-mini" data-trx="excel">Excel</button>' : ''}</div><div class="id-kaydir" style="max-height:520px"><table class="ds-tablo" style="margin-top:6px"><tr><th>#</th><th>Adı soyadı</th><th>Sınıf</th>${t.durum !== 'kayit' ? '<th>Puan</th><th>Rakip puanı</th>' : ''}<th>Oyun puanı</th></tr>${(t.tablo || []).map(x => `<tr><td>${x.sira}</td><td>${esc(x.ad || x.no)}</td><td>${esc(x.sinif || '')}</td>${t.durum !== 'kayit' ? `<td>${x.puan}</td><td>${x.bh}</td>` : ''}<td>${x.elo}</td></tr>`).join('')}</table></div></div>
      ${(t.seviye || []).length && t.durum !== 'kayit' ? `<div class="kart"><b>Sınıf seviyelerinin en iyileri</b>${t.seviye.map(x => `<div style="margin-top:6px">${esc(x.seviye)}. sınıflar: <b>${esc(x.ad)}</b> <span class="soluk">${esc(x.sinif)} · ${x.puan} puan</span></div>`).join('')}</div>` : ''}
      ${t.durum !== 'bitti' ? '<div class="dugmeler" style="justify-content:flex-start"><button class="bag" style="color:var(--kirmizi)" data-trx="iptal">Turnuvayı iptal et</button></div>' : ''}`;
  }
  async function trTik(ev) {
    const b = ev.target.closest('button'); if (!b) return false; const d = b.dataset; if (!d.trx) return false;
    const t = TR.V;
    try {
      if (d.trx === 'yenile') { await turnuva(); return true; }
      if (d.trx === 'sonGoster') { TR.goster = true; trCiz(); return true; }
      if (d.trx === 'yeni') { TR.goster = false; TR.V = null; trCiz(); return true; }
      if (d.trx === 'olustur') { const g = id => kok.querySelector('#' + id).value; const kb = g('trKayit');
        const r = await trRpc('umal_turnuva_olustur', { p_ad: g('trAd'), p_tur: g('trOyun'), p_lig_tur: +g('trLig'), p_eleme_kisi: +g('trEleme'), p_kayit_bitis: kb ? new Date(kb).toISOString() : null, p_odul: g('trOdul'), p_sinir: +g('trSinir') || 150 });
        if (!r.ok) { bilgi(r.hata, 'kirmizi'); return true; } await turnuva(); bilgi('Turnuva açıldı; öğrenciler Atlas → Oyunlar\'dan kayıt olabilir.', 'yesil'); return true; }
      if (d.trx === 'ilerle' || d.trx === 'zorla') { const i = kok.querySelector('#trBitis'); const bitis = i && i.value ? new Date(i.value) : new Date(Date.now() + 3600e3);
        if (d.trx === 'zorla' && !await onayla('Bu turda bitmemiş maçlar kapatılacak: sırası gelen öğrenci kaybetmiş sayılır. Devam edilsin mi?')) return true;
        const r = await trRpc('umal_turnuva_ilerle', { p_id: t.id, p_bitis: bitis.toISOString(), p_zorla: d.trx === 'zorla' });
        await turnuva(); bilgi(r.ok ? r.mesaj : r.hata, r.ok ? 'yesil' : 'kirmizi'); return true; }
      if (d.trx === 'iptal') { if (!await onayla(`“${t.ad}” iptal edilsin mi? Süren maçlar kapanır, kayıtlar silinmez.`)) return true; await trRpc('umal_turnuva_iptal', { p_id: t.id }); await turnuva(); return true; }
      if (d.trx === 'excel') { indir('Turnuva_' + t.ad.replace(/\s+/g, '_'), [['Sıra', 'Okul No', 'Adı Soyadı', 'Sınıf', 'Puan', 'Rakip puanı', 'Oyun puanı'], ...(t.tablo || []).map(x => [x.sira, x.no, x.ad, x.sinif, x.puan, x.bh, x.elo])]); return true; }
      if (d.trx === 'belge') { const E = (t.maclar || []).filter(m => m.asama === 'eleme'), son = Math.max(...E.map(m => m.tur)), f = E.find(m => m.tur === son), yari = E.filter(m => m.tur === son - 1);
        const kaz = m => m.sonuc === 'a' ? m.a : m.b, kay = m => m.sonuc === 'a' ? m.b : m.a;
        const L = []; if (f) { L.push([kaz(f), 'birinci']); L.push([kay(f), 'ikinci']); }
        yari.map(kay).filter(Boolean).sort((a, b) => { const s = no => ((t.tablo || []).find(x => x.no === no) || {}).sira || 999; return s(a.no) - s(b.no); }).slice(0, 1).forEach(k => L.push([k, 'üçüncü']));
        (t.seviye || []).forEach(x => { if (!L.some(([k]) => k && k.ad === x.ad)) L.push([{ ad: x.ad, sinif: x.sinif }, `${x.seviye}. sınıflar birincisi`]); });
        C.belgeOnizle(dyBelgeKabuk('Turnuva başarı belgeleri', L.filter(([k]) => k).map(([k, d_]) => seBelgeSayfa('BAŞARI BELGESİ', `Okulumuz ${esc(k.sinif || '')} sınıfı öğrencisi <b>${esc(k.ad)}</b>, okulumuzda düzenlenen “${esc(t.ad)}” ${esc(TR_OYUN[t.tur].toLocaleLowerCase(tr))} turnuvasında <b>${esc(d_)}</b> olmuştur. Gösterdiği başarıdan dolayı kendisini kutlarım.`)).join(''), false), 'Turnuva başarı belgeleri', false);
        return true; }
    } catch (e) { bilgi('İşlem yapılamadı: ' + (C.hataYaz ? C.hataYaz(e) : e.message || e), 'kirmizi'); return true; }
    return false;
  }

  // ================================================================ 17–22) TAHLİYE · ARIZA · KÜTÜPHANE · ZİYARETÇİ · DEMİRBAŞ · MEZUNLAR (27 Kasım 2026)
  // Ortak liste motoru: alan tanımlarından ekle / düzenle / ara / sil, Excel'den aktar, Excel'e ver, yazdır. Kayıtlar umal_idari'de (yalnız idare).
  const LM = { cfg: null, V: null, ara: '', ac: '', filtre: '', degisti: false };
  const lmBugun = () => bugun(), lmSaat = () => new Date().toTimeString().slice(0, 5);
  const LMC = {
    ariza: { baslik: 'Arıza ve Bakım', alt: 'fotoğraflı bildirim · yapıldı takibi · bekleme süresi', anahtar: () => 'ariza', yeni: '+ Arıza bildir', foto: true,
      alanlar: [['yer', 'Yer (sınıf / oda)', 'text'], ['tur', 'Türü', 'select', ['Elektrik', 'Su / tesisat', 'Mobilya (sıra, masa, dolap)', 'Kapı / pencere', 'Bilişim / projeksiyon / tahta', 'Isıtma', 'Temizlik', 'Bahçe / dış alan', 'Diğer']],
        ['aciklama', 'Açıklama', 'textarea'], ['bildiren', 'Bildiren', 'text'], ['tarih', 'Bildirim tarihi', 'date'], ['durum', 'Durum', 'select', ['Açık', 'Yapılıyor', 'Yapıldı']], ['kapanis', 'Yapıldığı tarih', 'date'], ['sorumlu', 'İlgilenen', 'text']],
      bos: () => ({ tarih: lmBugun(), durum: 'Açık', tur: 'Diğer' }),
      filtreler: [['', 'Hepsi'], ['acik', 'Açık olanlar', x => x.durum !== 'Yapıldı'], ['kapali', 'Yapılanlar', x => x.durum === 'Yapıldı']], varsayilanFiltre: 'acik',
      sirala: (a, b) => (a.durum === 'Yapıldı') - (b.durum === 'Yapıldı') || String(a.tarih).localeCompare(String(b.tarih)),
      bas: x => `${esc(x.yer || 'Yer yok')} · ${esc(x.tur || '')}`, sag: x => { const g = x.tarih ? Math.round(((x.durum === 'Yapıldı' && x.kapanis ? new Date(x.kapanis) : new Date()) - new Date(x.tarih)) / 864e5) : 0; return `<span style="color:${x.durum === 'Yapıldı' ? '#3ef08a' : g > 7 ? '#ff6b6b' : '#ff9a3a'}">${esc(x.durum)}${x.durum === 'Yapıldı' ? ` · ${g} günde` : ` · ${g} gündür`}</span>`; },
      altSatir: x => esc(String(x.aciklama || '').slice(0, 120)),
      hizli: x => x.durum !== 'Yapıldı' ? `<button class="ikincil id-mini" data-lmhizli="${esc(x.id)}">Yapıldı</button>` : '',
      hizliYap: x => { x.durum = 'Yapıldı'; x.kapanis = lmBugun(); },
      ozet: L => { const a = L.filter(x => x.durum !== 'Yapıldı'); return [[a.length, 'açık arıza'], [a.filter(x => x.tarih && (Date.now() - new Date(x.tarih)) / 864e5 > 7).length, '7 günden uzun bekleyen'], [L.filter(x => x.durum === 'Yapıldı').length, 'yapıldı']]; } },
    kutuphane: { baslik: 'Kütüphane', alt: 'kitaplar · ödünç verme · geciken kitaplar · en çok okuyan sınıflar', anahtar: () => 'kutuphane', yeni: '+ Kitap ekle', sekmeler: [['L', 'Kitaplar'], ['O', 'Ödünç']],
      alanlar: [['ad', 'Kitabın adı', 'text'], ['yazar', 'Yazarı', 'text'], ['tur', 'Türü', 'text'], ['yayinevi', 'Yayınevi', 'text'], ['demirbas', 'Demirbaş / kayıt no', 'text'], ['adet', 'Adet', 'number'], ['raf', 'Raf', 'text']],
      bos: () => ({ adet: 1 }), sirala: (a, b) => String(a.ad).localeCompare(String(b.ad), tr),
      bas: x => `${esc(x.ad || 'Adsız kitap')}`, sag: x => { const o = (LM.V.O || []).filter(y => y.kitap === x.id && !y.donus).length; return `<span class="soluk">${esc(x.yazar || '')}</span> · ${o ? `<span style="color:#ff9a3a">${o}/${+x.adet || 1} ödünçte</span>` : `<span style="color:#3ef08a">rafta</span>`}`; },
      altSatir: x => esc([x.tur, x.yayinevi, x.demirbas ? 'No ' + x.demirbas : '', x.raf ? 'Raf ' + x.raf : ''].filter(Boolean).join(' · ')),
      hizli: x => `<button class="ikincil id-mini" data-lmodunc="${esc(x.id)}">Ödünç ver</button>`,
      ozet: L => { const O = LM.V.O || [], acik = O.filter(y => !y.donus); return [[L.reduce((t, x) => t + (+x.adet || 1), 0), 'kitap'], [acik.length, 'ödünçte'], [acik.filter(y => y.son && y.son < lmBugun()).length, 'geciken']]; } },
    ziyaretci: { baslik: 'Ziyaretçi Kaydı', alt: 'giriş-çıkış saati · kimi görmeye geldiği', anahtar: () => 'ziyaretci:' + egitimYili(), yeni: '+ Ziyaretçi girişi',
      alanlar: [['ad', 'Ziyaretçinin adı soyadı', 'text'], ['yakinlik', 'Kim', 'select', ['Veli', 'Mezun', 'Resmî görevli', 'Tedarikçi / teknik servis', 'Misafir', 'Diğer']], ['kime', 'Kimi görmeye geldi', 'text'], ['neden', 'Ziyaret nedeni', 'text'],
        ['tarih', 'Tarih', 'date'], ['giris', 'Giriş saati', 'time'], ['cikis', 'Çıkış saati', 'time'], ['kart', 'Ziyaretçi kartı no', 'text']],
      bos: () => ({ tarih: lmBugun(), giris: lmSaat(), yakinlik: 'Veli' }),
      filtreler: [['bugun', 'Bugün', x => x.tarih === lmBugun()], ['iceride', 'İçeride olanlar', x => !x.cikis], ['', 'Hepsi']], varsayilanFiltre: 'bugun',
      sirala: (a, b) => String(b.tarih + b.giris).localeCompare(String(a.tarih + a.giris)),
      bas: x => `${esc(x.ad || 'Adsız')} <span class="soluk">· ${esc(x.yakinlik || '')}</span>`, sag: x => `${esc(tGos(x.tarih))} ${esc(x.giris || '')}–${x.cikis ? esc(x.cikis) : '<span style="color:#ff9a3a">içeride</span>'}`,
      altSatir: x => esc([x.kime ? 'Görüşülen: ' + x.kime : '', x.neden].filter(Boolean).join(' · ')),
      hizli: x => !x.cikis ? `<button class="ikincil id-mini" data-lmhizli="${esc(x.id)}">Çıkış yaptı</button>` : '', hizliYap: x => { x.cikis = lmSaat(); },
      ozet: L => [[L.filter(x => x.tarih === lmBugun()).length, 'bugünkü ziyaretçi'], [L.filter(x => !x.cikis && x.tarih === lmBugun()).length, 'şu an içeride'], [L.length, 'bu yıl toplam']] },
    demirbas: { baslik: 'Demirbaş', alt: 'yer yer taşınır listesi · durum · sayım', anahtar: () => 'demirbas', yeni: '+ Demirbaş ekle',
      alanlar: [['yer', 'Bulunduğu yer', 'text'], ['ad', 'Malzemenin adı', 'text'], ['adet', 'Adet', 'number'], ['durum', 'Durumu', 'select', ['Sağlam', 'Onarım gerekli', 'Kullanılamaz']], ['no', 'Taşınır / demirbaş no', 'text'], ['marka', 'Marka / model', 'text'], ['yil', 'Edinme yılı', 'text'], ['not', 'Not', 'text']],
      bos: () => ({ adet: 1, durum: 'Sağlam' }), filtreler: [['', 'Hepsi'], ['onarim', 'Onarım / kullanılamaz', x => x.durum !== 'Sağlam']],
      sirala: (a, b) => sinifSira(a.yer || '', b.yer || '') || String(a.ad).localeCompare(String(b.ad), tr), grup: x => x.yer || 'Yer belirtilmemiş',
      bas: x => `${esc(x.ad || 'Adsız')} <span class="soluk">× ${esc(x.adet || 1)}</span>`, sag: x => `<span style="color:${x.durum === 'Sağlam' ? '#3ef08a' : x.durum === 'Kullanılamaz' ? '#ff6b6b' : '#ff9a3a'}">${esc(x.durum || '')}</span>`,
      altSatir: x => esc([x.no ? 'No ' + x.no : '', x.marka, x.yil, x.not].filter(Boolean).join(' · ')),
      ozet: L => [[new Set(L.map(x => x.yer)).size, 'yer'], [L.reduce((t, x) => t + (+x.adet || 1), 0), 'malzeme'], [L.filter(x => x.durum !== 'Sağlam').reduce((t, x) => t + (+x.adet || 1), 0), 'onarım / kullanılamaz']] },
    mezun: { baslik: 'Mezunlar', alt: 'yerleştikleri üniversite ve bölüm · yıllara göre başarı', anahtar: () => 'mezun', yeni: '+ Mezun ekle',
      alanlar: [['yil', 'Mezuniyet yılı', 'text'], ['ad', 'Adı soyadı', 'text'], ['sinif', 'Son sınıfı', 'text'], ['universite', 'Üniversite', 'text'], ['bolum', 'Bölüm', 'text'], ['tur', 'Program', 'select', ['Lisans', 'Önlisans', 'Yurt dışı', 'Yerleşmedi / tekrar', 'Diğer']], ['il', 'İl', 'text'], ['puan', 'Sıralama / puan', 'text'], ['not', 'Not', 'text']],
      bos: () => ({ yil: String(new Date().getFullYear()), tur: 'Lisans' }), sirala: (a, b) => String(b.yil).localeCompare(String(a.yil)) || String(a.ad).localeCompare(String(b.ad), tr), grup: x => (x.yil || 'Yıl yok') + ' mezunları',
      bas: x => `${esc(x.ad || 'Adsız')} <span class="soluk">${esc(x.sinif || '')}</span>`, sag: x => `${esc(x.universite || '')}${x.bolum ? ' · ' + esc(x.bolum) : ''}`, altSatir: x => esc([x.tur, x.il, x.puan].filter(Boolean).join(' · ')),
      ozet: L => { const y = String(Math.max(0, ...L.map(x => +x.yil || 0)) || ''), S = L.filter(x => x.yil === y); return [[L.length, 'mezun kaydı'], [S.length, (y || '—') + ' mezunu'], [S.filter(x => x.tur === 'Lisans').length, (y || '') + ' lisansa yerleşen']]; } }
  };
  const LM_ODUNC = [['kitap', 'Kitap', 'kitap'], ['ogr', 'Öğrenci', 'ogr'], ['verilis', 'Veriliş', 'date'], ['son', 'Son iade günü', 'date'], ['donus', 'İade edildiği gün', 'date']];
  async function lmAc(id) {
    LM.cfg = LMC[id]; LM.ara = ''; LM.ac = ''; LM.sek = 'L'; LM.filtre = LM.cfg.varsayilanFiltre || '';
    try { LM.V = (await oku(LM.cfg.anahtar())) || { L: [] }; } catch (e) { kok.innerHTML = bas(LM.cfg.baslik) + `<div class="kart">${kurulumHata(e)}</div>`; return; }
    LM.V.L = LM.V.L || []; if (id === 'kutuphane') LM.V.O = LM.V.O || []; LM.degisti = false; lmCiz();
  }
  async function lmKaydet(sessiz) { try { await yaz(LM.cfg.anahtar(), LM.V); LM.degisti = false; if (!sessiz) bilgi('Kaydedildi.', 'yesil'); } catch (e) { bilgi('Kaydedilemedi: ' + C.hataYaz(e), 'kirmizi'); } }
  const lmOdunc = () => LM.sek === 'O';
  const lmAlanlar = () => lmOdunc() ? LM_ODUNC : LM.cfg.alanlar;
  function lmGirdiHtml(x, [k, ad, tip, sec]) {
    const v = x[k] ?? '', d = `data-lmalan="${esc(x.id)}|${k}"`;
    if (tip === 'select') return `<label>${ad}<select ${d}>${[...new Set([...(sec || []), v].filter(Boolean))].map(o => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`;
    if (tip === 'textarea') return `<label class="genis">${ad}<textarea ${d} rows="2">${esc(v)}</textarea></label>`;
    if (tip === 'ogr') return `<label>${ad}<input ${d} list="lmOgrL" value="${esc(v ? (seOgr(v) ? `${v} · ${seOgr(v).ad} · ${seOgr(v).sinif}` : v) : '')}" placeholder="No ya da ad yazın"></label>`;
    if (tip === 'kitap') return `<label>${ad}<select ${d}><option value="">Kitap seçin…</option>${LM.V.L.slice().sort(LM.cfg.sirala).map(b => `<option value="${esc(b.id)}" ${b.id === v ? 'selected' : ''}>${esc(b.ad)}${b.yazar ? ' · ' + esc(b.yazar) : ''}</option>`).join('')}</select></label>`;
    return `<label>${ad}<input ${d} ${tip !== 'text' ? `type="${tip}"` : ''} value="${esc(v)}"></label>`;
  }
  function lmCiz() {
    const c = LM.cfg, O = lmOdunc(), L0 = O ? LM.V.O : LM.V.L, q = norm(LM.ara);
    const f = (c.filtreler || []).find(z => z[0] === LM.filtre && z[2]);
    const metin = x => O ? norm([(LM.V.L.find(b => b.id === x.kitap) || {}).ad, x.ogr, (seOgr(x.ogr) || {}).ad, (seOgr(x.ogr) || {}).sinif].join(' ')) : norm(c.alanlar.map(([k]) => x[k]).join(' '));
    const L = L0.filter(x => (O ? (LM.filtre === 'iade' ? x.donus : LM.filtre === 'gec' ? !x.donus && x.son && x.son < lmBugun() : LM.filtre === 'hepsi' ? true : !x.donus) : (!f || f[2](x))) && (!q || metin(x).includes(q)))
      .sort(O ? (a, b) => String(a.son).localeCompare(String(b.son)) : c.sirala);
    const ozet = c.ozet(LM.V.L);
    const satir = x => {
      if (O) { const b = LM.V.L.find(k => k.id === x.kitap) || {}, gec = !x.donus && x.son && x.son < lmBugun();
        return `<div class="kart" style="padding:10px 14px"><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><button data-lmac="${esc(x.id)}" style="all:unset;cursor:pointer;flex:1"><b>${esc(b.ad || 'Silinmiş kitap')}</b> <span class="soluk">→ ${esc(x.ogr ? seOgrAd(x.ogr) : '—')}</span><div class="soluk kucuk">Veriliş ${esc(tGos(x.verilis))} · son gün ${esc(tGos(x.son))}${x.donus ? ' · iade ' + esc(tGos(x.donus)) : ''}</div></button>
          <span style="color:${x.donus ? '#3ef08a' : gec ? '#ff6b6b' : '#ff9a3a'}">${x.donus ? 'İade edildi' : gec ? 'Gecikti' : 'Ödünçte'}</span>${!x.donus ? `<button class="ikincil id-mini" data-lmiade="${esc(x.id)}">İade alındı</button>` : ''}</div>${LM.ac === x.id ? lmForm(x) : ''}</div>`; }
      return `<div class="kart" style="padding:10px 14px"><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><button data-lmac="${esc(x.id)}" style="all:unset;cursor:pointer;flex:1;min-width:200px"><b>${c.bas(x)}</b>${c.altSatir ? `<div class="soluk kucuk">${c.altSatir(x)}</div>` : ''}</button><span>${c.sag(x)}</span>${c.hizli ? c.hizli(x) : ''}</div>
        ${c.foto && (x.foto || []).length && LM.ac !== x.id ? `<div style="display:flex;gap:6px;margin-top:6px">${x.foto.slice(0, 4).map(p => `<img data-sefotoyol="${esc(p.yol)}" alt="" style="width:64px;height:48px;object-fit:cover;border-radius:7px;background:var(--koyu)">`).join('')}</div>` : ''}${LM.ac === x.id ? lmForm(x) : ''}</div>`;
    };
    let govde = '', grp = '';
    L.forEach(x => { const g = !O && c.grup ? c.grup(x) : ''; if (g && g !== grp) { grp = g; govde += `<h3 style="margin:14px 2px 6px;font-size:14px;letter-spacing:.04em;color:var(--soluk)">${esc(g)}</h3>`; } govde += satir(x); });
    const filt = O ? [['', 'Ödünçte'], ['gec', 'Geciken'], ['iade', 'İade edilen'], ['hepsi', 'Hepsi']] : (c.filtreler || []);
    kok.innerHTML = bas(c.baslik, esc(c.alt) + ' · yalnız idare görür', `<button class="birincil" data-lm="kaydet">Kaydet</button>`) +
      `<div class="id-say">${ozet.map(([n, a]) => `<div><b>${n}</b><span>${esc(a)}</span></div>`).join('')}</div>
      ${c.sekmeler ? `<div class="id-adimlar">${c.sekmeler.map(([k, a]) => `<button data-lmsek="${k}" style="${LM.sek === k ? 'border-color:var(--neon);color:#fff' : ''}">${a}</button>`).join('')}${LM.sek === 'O' ? '<button data-lm="okuyan">En çok okuyan sınıflar</button>' : ''}</div>` : ''}
      <div class="kart"><div class="id-satir"><input data-lmara="1" placeholder="Ara…" value="${esc(LM.ara)}"><button class="birincil" data-lm="yeni">${O ? '+ Ödünç ver' : esc(c.yeni)}</button>
        ${!O ? `<label class="ikincil id-mini" style="cursor:pointer">Excel'den aktar<input type="file" data-lmexcel="1" accept=".xlsx,.xls,.csv,.txt" hidden></label>` : ''}<button class="ikincil id-mini" data-lm="excel">Excel</button><button class="ikincil id-mini" data-lm="yazdir">Yazdır</button></div>
        ${filt.length ? `<div class="oy-cip" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">${filt.map(([k, a]) => `<button class="cip mini" data-lmfiltre="${k}" style="${LM.filtre === k ? 'border-color:var(--neon);color:var(--neon);background:rgba(34,232,255,.12)' : ''}">${esc(a)}</button>`).join('')}</div>` : ''}<div id="idBilgi" class="id-bilgi"></div></div>
      ${govde || '<div class="kart soluk">Kayıt yok.</div>'}<datalist id="lmOgrL">${OGR.map(o => `<option value="${esc(o.no)} · ${esc(o.ad)} · ${esc(o.sinif)}">`).join('')}</datalist><div id="lmEk"></div>`;
    if (c.foto) seFotoYukle();
  }
  function lmForm(x) {
    const c = LM.cfg;
    return `<div class="id-form" style="margin-top:10px">${lmAlanlar().map(a => lmGirdiHtml(x, a)).join('')}</div>
      ${c.foto && !lmOdunc() ? `<span class="id-et">Fotoğraflar</span><div style="display:flex;flex-wrap:wrap;gap:8px">${(x.foto || []).map((f, i) => `<div style="position:relative"><img data-sefotoyol="${esc(f.yol)}" alt="" style="width:120px;height:90px;object-fit:cover;border-radius:10px;background:var(--koyu)"><button data-lmfotosil="${esc(x.id)}|${i}" style="position:absolute;top:4px;right:4px;background:rgba(0,0,0,.6);border:0;color:#fff;border-radius:8px;cursor:pointer">✕</button></div>`).join('')}
        <label class="ikincil" style="cursor:pointer;width:120px;height:90px;display:grid;place-items:center;border-radius:10px;border:1.5px dashed var(--cizgi);text-align:center">+ Fotoğraf<input type="file" data-lmfoto="${esc(x.id)}" accept="image/*" multiple hidden></label></div>` : ''}
      <div class="dugmeler" style="justify-content:flex-start;margin:10px 0 0"><button class="birincil" data-lm="kaydet">Kaydet</button><button class="bag" style="color:var(--kirmizi);margin-left:auto" data-lmsil="${esc(x.id)}">Sil</button></div>`;
  }
  const lmListe = () => lmOdunc() ? LM.V.O : LM.V.L;
  function lmGirdi(ev) { const t = ev.target, d = t.dataset;
    if (d.lmara) { LM.ara = t.value; const p = t.selectionStart; lmCiz(); const i = kok.querySelector('[data-lmara]'); if (i) { i.focus(); i.setSelectionRange(p, p); } return; }
    if (d.lmalan) { const [id, k] = d.lmalan.split('|'), x = lmListe().find(z => z.id === id); if (!x) return; let v = t.value;
      if (k === 'ogr') { const no = (v.match(/^\s*(\d{1,6})\b/) || [])[1]; const o = no ? seOgr(no) : OGR.find(z => norm(z.ad) === norm(v)); if (o) v = String(o.no); else return; }
      x[k] = v; LM.degisti = true; if (t.tagName === 'SELECT') { if (k === 'durum' && v === 'Yapıldı' && !x.kapanis) x.kapanis = lmBugun(); } } }
  async function lmDosya(ev) { const t = ev.target, d = t.dataset || {};
    if (d.lmfoto && t.files.length) { const x = LM.V.L.find(z => z.id === d.lmfoto), F = [...t.files]; t.value = ''; let n = 0, hata = ''; bilgi(`${F.length} fotoğraf yükleniyor…`);
      for (const f of F) { try { const j = await seJpeg(f); const yol = `${LM.cfg.anahtar()}/${x.id}/${crypto.randomUUID ? crypto.randomUUID() : uid()}.jpg`;
          const { error } = await C.sb.storage.from('umal-etkinlik').upload(yol, j, { contentType: 'image/jpeg', upsert: false }); if (error) throw error; (x.foto = x.foto || []).push({ yol }); n++; } catch (e) { hata = `${f.name}: ${e.message || e}`; } }
      if (n) await lmKaydet(true); lmCiz(); if (n) bilgi(`${n} fotoğraf eklendi.`, 'yesil'); if (hata) uyar(hata); return; }
    if (d.lmexcel && t.files.length) { const f = t.files[0]; t.value = '';
      try { const R = (await dosyaSatirlar(f)).map(r => (Array.isArray(r) ? r : [r]).map(z => String(z ?? '').trim())); const A = LM.cfg.alanlar;
        const TAKMA = { ad: ['kitap', 'kitap adi', 'eser', 'eser adi', 'kitabin adi', 'malzeme', 'malzeme adi', 'cinsi', 'adi soyadi', 'ad soyad', 'ziyaretci', 'isim'], yazar: ['yazari'], yer: ['bulundugu yer', 'oda', 'sinif', 'konum', 'yeri'], adet: ['miktar', 'sayi', 'adedi'],
          demirbas: ['demirbas no', 'kayit no', 'demirbas'], no: ['tasinir no', 'sicil no', 'demirbas no'], universite: ['universite', 'kazandigi universite', 'okul'], bolum: ['bolum', 'kazandigi bolum', 'program adi'], yil: ['mezuniyet yili', 'yil', 'mezuniyet'] };
        const esle = h => { const n = norm(h); if (!n) return -1; let i = A.findIndex(([k, ad]) => n === norm(ad) || n === norm(k)); if (i >= 0) return i;
          i = A.findIndex(([k]) => (TAKMA[k] || []).includes(n)); if (i >= 0) return i; return A.findIndex(([k, ad]) => { const a = norm(ad); return a.includes(n) || n.includes(a.split(' ')[0]); }); };
        let bi = R.findIndex(r => r.filter(h => esle(h) >= 0).length >= 2); if (bi < 0) { uyar('Başlık satırı tanınmadı. İlk satırda sütun adları olsun (ör. ' + A.slice(0, 4).map(a => a[1]).join(', ') + ').'); return; }
        const map = R[bi].map(esle); let n = 0;
        R.slice(bi + 1).forEach(r => { if (!r.some(Boolean)) return; const x = Object.assign({ id: uid() }, LM.cfg.bos ? LM.cfg.bos() : {}); map.forEach((m, i) => { if (m >= 0 && r[i]) x[A[m][0]] = r[i]; }); LM.V.L.push(x); n++; });
        LM.degisti = true; lmCiz(); bilgi(`${f.name}: ${n} kayıt eklendi (${map.filter(m => m >= 0).length} sütun eşleşti). Kontrol edip Kaydet'e basın.`, 'yesil'); } catch (e) { uyar(`${f.name}: ${e.message || e}`); } }
  }
  async function lmTik(ev) {
    const b = ev.target.closest('button'); if (!b) return false; const d = b.dataset, c = LM.cfg;
    if (d.lm === 'kaydet') { await lmKaydet(); return true; }
    if (d.lmsek) { LM.sek = d.lmsek; LM.ac = ''; LM.filtre = d.lmsek === 'O' ? '' : (c.varsayilanFiltre || ''); lmCiz(); return true; }
    if (d.lmfiltre !== undefined) { LM.filtre = d.lmfiltre; lmCiz(); return true; }
    if (d.lmac) { LM.ac = LM.ac === d.lmac ? '' : d.lmac; lmCiz(); return true; }
    if (d.lm === 'yeni') { const x = lmOdunc() ? { id: uid(), kitap: '', ogr: '', verilis: lmBugun(), son: gunEkle(lmBugun(), 15), donus: '' } : Object.assign({ id: uid() }, c.bos ? c.bos() : {});
      lmListe().unshift(x); LM.ac = x.id; LM.filtre = lmOdunc() ? '' : ''; LM.ara = ''; LM.degisti = true; lmCiz(); return true; }
    if (d.lmodunc) { const x = { id: uid(), kitap: d.lmodunc, ogr: '', verilis: lmBugun(), son: gunEkle(lmBugun(), 15), donus: '' }; LM.V.O.unshift(x); LM.sek = 'O'; LM.filtre = ''; LM.ac = x.id; LM.ara = ''; LM.degisti = true; lmCiz(); return true; }
    if (d.lmiade) { const x = LM.V.O.find(z => z.id === d.lmiade); if (x) { x.donus = lmBugun(); await lmKaydet(true); lmCiz(); bilgi('İade alındı.', 'yesil'); } return true; }
    if (d.lmhizli) { const x = LM.V.L.find(z => z.id === d.lmhizli); if (x) { c.hizliYap(x); await lmKaydet(true); lmCiz(); } return true; }
    if (d.lmsil) { const L = lmListe(), x = L.find(z => z.id === d.lmsil); if (!x || !await onayla('Bu kayıt silinsin mi?')) return true;
      if ((x.foto || []).length) await C.sb.storage.from('umal-etkinlik').remove(x.foto.map(f => f.yol)); L.splice(L.indexOf(x), 1); await lmKaydet(true); lmCiz(); return true; }
    if (d.lmfotosil) { const [id, i] = d.lmfotosil.split('|'), x = LM.V.L.find(z => z.id === id), f = x && x.foto[+i]; if (!f || !await onayla('Fotoğraf silinsin mi?')) return true; await C.sb.storage.from('umal-etkinlik').remove([f.yol]); x.foto.splice(+i, 1); await lmKaydet(true); lmCiz(); return true; }
    if (d.lm === 'okuyan') { const S = {}; LM.V.O.forEach(x => { const o = seOgr(x.ogr); if (o) S[o.sinif] = (S[o.sinif] || 0) + 1; });
      C.pencereAc(`<h2 style="margin-top:0">En çok okuyan sınıflar</h2><table class="ds-tablo">${Object.entries(S).sort((a, b) => b[1] - a[1]).map(([s, n], i) => `<tr><td>${i + 1}</td><td>${esc(s)}</td><td>${n} kitap</td></tr>`).join('') || '<tr><td>Henüz ödünç kaydı yok.</td></tr>'}</table>`); return true; }
    if (d.lm === 'excel' || d.lm === 'yazdir') { const A = lmAlanlar(), L = lmListe().slice().sort(lmOdunc() ? (a, b) => String(a.son).localeCompare(String(b.son)) : c.sirala);
      const deger = (x, [k, , tip]) => tip === 'kitap' ? ((LM.V.L.find(z => z.id === x[k]) || {}).ad || '') : tip === 'ogr' ? (x[k] ? seOgrAd(x[k]) : '') : tip === 'date' ? (x[k] ? tGos(x[k]) : '') : String(x[k] ?? '');
      const ad = c.baslik + (lmOdunc() ? ' - Ödünç' : '');
      if (d.lm === 'excel') { indir(ad.replace(/\s+/g, '_') + '_' + lmBugun(), [A.map(a => a[1]), ...L.map(x => A.map(a => deger(x, a)))]); return true; }
      C.belgeOnizle(dyBelgeKabuk(ad, `<section class="sy">${dyUst()}<h1>${esc(ad.toLocaleUpperCase(tr))}</h1><table><thead><tr><th style="width:8mm">#</th>${A.filter(a => a[2] !== 'textarea').map(a => `<th>${esc(a[1])}</th>`).join('')}</tr></thead><tbody>${L.map((x, i) => `<tr><td>${i + 1}</td>${A.filter(a => a[2] !== 'textarea').map(a => `<td>${esc(deger(x, a))}</td>`).join('')}</tr>`).join('')}</tbody></table>${seImza()}</section>`, A.length > 6), ad, A.length > 6); return true; }
    return false;
  }

  // ---- Tahliye yoklaması: tatbikatta ya da gerçek olayda sınıf sınıf sayım. İnternet kesilirse işaretler telefonda saklanır, bağlantı gelince gönderilir.
  const TH = { V: null, ac: '', degisti: false };
  const TH_YEDEK = 'umal_tahliye_yedek';
  async function tahliye() {
    let V = null; try { V = await oku('tahliye'); } catch (e) {}
    let y = null; try { y = JSON.parse(localStorage.getItem(TH_YEDEK) || 'null'); } catch (e) {}
    if (y && (!V || (y.guncel || '') > (V.guncel || ''))) V = y;   // gönderilmemiş yerel işaretler önde
    TH.V = V || { L: [] }; TH.V.L = TH.V.L || []; thCiz(); thGonder();
    if (!TH.dinle) { TH.dinle = true; window.addEventListener('online', () => thGonder()); }
  }
  function thYerel() { TH.V.guncel = new Date().toISOString(); try { localStorage.setItem(TH_YEDEK, JSON.stringify(TH.V)); } catch (e) {} }
  async function thGonder() { try { await yaz('tahliye', TH.V); localStorage.removeItem(TH_YEDEK); TH.cevrimdisi = false; } catch (e) { TH.cevrimdisi = true; } const s = kok && kok.querySelector('#thAg'); if (s) s.innerHTML = thAgYazi(); }
  const thAgYazi = () => TH.cevrimdisi ? '<span style="color:#ff9a3a">● Bağlantı yok: işaretler bu cihazda saklanıyor, bağlantı gelince gönderilecek.</span>' : '<span style="color:#3ef08a">● Kaydedildi</span>';
  const thSure = (a, b) => { const s = Math.max(0, Math.round((new Date(b || Date.now()) - new Date(a)) / 1000)); return `${Math.floor(s / 60)} dk ${String(s % 60).padStart(2, '0')} sn`; };
  function thCiz() {
    const A = TH.V.L.find(x => !x.bitis), S = siniflar();
    if (!A) { kok.innerHTML = bas('Tahliye Yoklaması', 'tatbikat ya da acil durumda sınıf sınıf sayım · yalnız idare görür') +
      `<div class="kart"><b style="font-size:15px">Yeni tahliye başlat</b><div class="soluk kucuk" style="margin:4px 0 10px">Toplanma alanında her sınıfı "tam" ya da eksik öğrencileriyle işaretleyin. İnternet kesilse bile işaretler bu telefonda saklanır, bağlantı gelince gönderilir. Bunun için sayfayı tatbikattan önce açmış olmanız yeterli.</div>
        <div class="id-satir"><select id="thTur"><option>Deprem tatbikatı</option><option>Yangın tatbikatı</option><option>Gerçek olay</option><option>Diğer</option></select><button class="birincil" data-th="baslat">Tahliyeyi başlat</button></div><div id="idBilgi" class="id-bilgi"></div></div>
        ${TH.V.L.length ? `<div class="kart"><b>Geçmiş tahliyeler</b>${TH.V.L.slice().reverse().map(x => { const v = Object.values(x.sinif || {}); return `<div class="id-satir" style="margin-top:8px"><span style="flex:1">${esc(tGos(x.baslangic.slice(0, 10)))} · ${esc(x.tur)} · ${v.length}/${x.toplam} sınıf · ${v.reduce((t, s) => t + (s.eksik || []).length, 0)} eksik · süre ${esc(thSure(x.baslangic, x.bitis))}</span><button class="ikincil id-mini" data-thrapor="${esc(x.id)}">Rapor</button></div>`; }).join('')}</div>` : ''}`; return; }
    const sayilan = S.filter(s => A.sinif[s]), eksikTop = Object.values(A.sinif).reduce((t, s) => t + (s.eksik || []).length, 0);
    const sec = TH.ac && S.includes(TH.ac) ? TH.ac : '';
    kok.innerHTML = bas('Tahliye Yoklaması', `${esc(A.tur)} · başlangıç ${esc(new Date(A.baslangic).toLocaleTimeString(tr, { hour: '2-digit', minute: '2-digit' }))}`, `<button class="birincil" data-th="bitir">Tahliyeyi bitir</button>`) +
      `<div class="id-say"><div><b>${sayilan.length}/${S.length}</b><span>sınıf sayıldı</span></div><div><b style="color:${eksikTop ? '#ff6b6b' : '#3ef08a'}">${eksikTop}</b><span>eksik öğrenci</span></div><div><b id="thSaat">${esc(thSure(A.baslangic))}</b><span>geçen süre</span></div></div>
      <div id="thAg" class="soluk kucuk" style="margin-bottom:8px">${thAgYazi()}</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px">${S.map(s => { const k = A.sinif[s]; const r = !k ? 'var(--kart)' : (k.eksik || []).length ? 'rgba(255,107,107,.25)' : 'rgba(62,240,138,.22)';
        return `<button data-thsinif="${esc(s)}" style="padding:14px 6px;border-radius:12px;border:1.5px solid ${sec === s ? 'var(--neon)' : 'var(--cizgi)'};background:${r};color:#fff;font-weight:800;font-size:17px;cursor:pointer">${esc(s)}<small style="display:block;font-weight:600;font-size:11.5px;color:var(--soluk)">${!k ? 'sayılmadı' : (k.eksik || []).length ? k.eksik.length + ' eksik' : 'tam'}</small></button>`; }).join('')}</div>
      ${sec ? thSinifPanel(A, sec) : ''}${eksikTop ? `<div class="kart" style="border-color:rgba(255,107,107,.6)"><b>Eksik öğrenciler</b>${Object.entries(A.sinif).filter(([, k]) => (k.eksik || []).length).sort((a, b) => sinifSira(a[0], b[0])).map(([s, k]) => `<div style="margin-top:6px"><b>${esc(s)}:</b> ${k.eksik.map(no => esc((seOgr(no) || { ad: no }).ad)).join(', ')}</div>`).join('')}</div>` : ''}`;
    clearInterval(TH.z); TH.z = setInterval(() => { const e = document.getElementById('thSaat'); if (!e) { clearInterval(TH.z); return; } e.textContent = thSure(A.baslangic); }, 1000);
  }
  function thSinifPanel(A, s) {
    const k = A.sinif[s] || { eksik: [] }, O = OGR.filter(o => o.sinif === s).sort((a, b) => a.ad.localeCompare(b.ad, tr));
    return `<div class="kart" style="border-color:var(--neon);margin-top:12px"><div class="id-satir"><b style="flex:1;font-size:17px">${esc(s)} · ${O.length} öğrenci</b><button class="birincil" data-thtam="${esc(s)}" style="min-height:48px">Sınıf tam</button></div>
      <div class="soluk kucuk" style="margin:6px 0">Eksik öğrenci varsa adına dokunun (kırmızı = eksik), sonra "Eksikleri kaydet".</div>
      <div class="id-ogr" style="max-height:none">${O.map(o => `<button data-theksik="${esc(s)}|${esc(o.no)}" style="${(k.eksik || []).includes(String(o.no)) ? 'border-color:#ff6b6b;background:rgba(255,107,107,.22);color:#fff' : ''}"><b>${esc(o.no)}</b>${esc(o.ad)}</button>`).join('')}</div>
      <div class="dugmeler" style="justify-content:flex-start;margin:10px 0 0"><button class="ikincil" data-thkaydet="${esc(s)}">Eksikleri kaydet</button></div></div>`;
  }
  function thRapor(x) {
    const S = Object.keys(x.sinif || {}).sort(sinifSira);
    return dyBelgeKabuk('Tahliye raporu', `<section class="sy">${dyUst()}<h1>TAHLİYE YOKLAMA RAPORU</h1><div style="margin-bottom:3mm">${esc(x.tur)} · ${esc(tGos(x.baslangic.slice(0, 10)))} · başlangıç ${esc(new Date(x.baslangic).toLocaleTimeString(tr, { hour: '2-digit', minute: '2-digit' }))} · toplam süre ${esc(thSure(x.baslangic, x.bitis))} · ${S.length}/${x.toplam} sınıf sayıldı</div>
      <table><thead><tr><th style="width:18mm">Sınıf</th><th style="width:32mm">Sayım süresi</th><th style="width:18mm">Durum</th><th>Eksik öğrenciler</th></tr></thead><tbody>${S.map(s => { const k = x.sinif[s]; return `<tr><td>${esc(s)}</td><td>${esc(thSure(x.baslangic, k.saat))}</td><td>${(k.eksik || []).length ? k.eksik.length + ' eksik' : 'Tam'}</td><td>${esc((k.eksik || []).map(no => (seOgr(no) || { ad: no }).ad).join(', '))}</td></tr>`; }).join('')}</tbody></table>${seImza()}</section>`, false);
  }
  async function thTik(ev) {
    const b = ev.target.closest('button'); if (!b) return false; const d = b.dataset, A = TH.V.L.find(x => !x.bitis);
    if (d.th === 'baslat') { TH.V.L.push({ id: uid(), tur: kok.querySelector('#thTur').value, baslangic: new Date().toISOString(), toplam: siniflar().length, sinif: {} }); TH.ac = ''; thYerel(); thCiz(); thGonder(); return true; }
    if (d.thsinif) { TH.ac = TH.ac === d.thsinif ? '' : d.thsinif; thCiz(); return true; }
    if (d.theksik && A) { const [s, no] = d.theksik.split('|'); A._tas = A._tas || {}; const k = A._tas[s] || (A._tas[s] = [...((A.sinif[s] || {}).eksik || [])]); const i = k.indexOf(no); if (i >= 0) k.splice(i, 1); else k.push(no);
      b.style.cssText = k.includes(no) ? 'border-color:#ff6b6b;background:rgba(255,107,107,.22);color:#fff' : ''; return true; }
    if ((d.thtam || d.thkaydet) && A) { const s = d.thtam || d.thkaydet; A.sinif[s] = { eksik: d.thtam ? [] : [...((A._tas || {})[s] || ((A.sinif[s] || {}).eksik || []))], saat: new Date().toISOString() }; if (A._tas) delete A._tas[s];
      TH.ac = ''; thYerel(); thCiz(); thGonder(); return true; }
    if (d.th === 'bitir' && A) { if (!await onayla(`Tahliye bitirilsin mi? ${siniflar().filter(s => A.sinif[s]).length}/${siniflar().length} sınıf sayıldı.`)) return true; delete A._tas; A.bitis = new Date().toISOString(); thYerel(); await thGonder(); thCiz(); C.belgeOnizle(thRapor(A), 'Tahliye raporu', false); return true; }
    if (d.thrapor) { const x = TH.V.L.find(z => z.id === d.thrapor); if (x) C.belgeOnizle(thRapor(x), 'Tahliye raporu', false); return true; }
    return false;
  }

  // ================================================================ 14) EVDE EĞİTİM ALAN ÖĞRENCİLER (27 Kasım 2026)
  // Resmî yazı (PDF, Word ya da metni yapıştırarak) okunur: öğrenci okul listesinden bulunur, yazının sayısı/tarihi ve eğitim dönemi alınır;
  // öğrencinin aldığı dersler, haftalık saatleri ve dersin öğretmenleri sınıfının ders programından kendiliğinden yazılır.
  // Yazının kendisi saklanmaz; yalnız bu bilgiler umal_idari 'evde:<yıl>' içinde durur (yalnız idare görür). Sağlık bilgisi tutulmaz.
  const EE = { yil: egitimYili(), V: { L: [] }, ac: '', degisti: false };
  const eeNorm = s => String(s || '').replace(/İ/g, 'i').replace(/I/g, 'ı').toLocaleLowerCase(tr).replace(/[çğıöşü]/g, c => ({ 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u' }[c])).replace(/\s+/g, ' ').trim();
  const eeTarih = s => { const m = String(s).match(/(\d{1,2})[./](\d{1,2})[./](\d{4})/); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : ''; };
  async function evde() { EE.V = (await oku('evde:' + EE.yil)) || { L: [] }; EE.V.L = EE.V.L || []; EE.degisti = false; eeCiz(); }
  function eeDersler(sinif) {   // sınıfın ders programından: ders → haftalık saat ve öğretmenler
    const H = ((PRG && PRG.siniflar) || {})[sinif] || {}, M = new Map();
    Object.entries(H).forEach(([k, h]) => { if (!h || !h.ders || +k.split('-')[0] > 4) return; const x = M.get(h.ders) || { ders: h.ders, saat: 0, ogretmen: [] }; x.saat++; (h.ogretmen || []).forEach(o => { if (!x.ogretmen.includes(o)) x.ogretmen.push(o); }); M.set(h.ders, x); });
    return [...M.values()].sort((a, b) => b.saat - a.saat || a.ders.localeCompare(b.ders, tr));
  }
  function eeYaziCoz(metin) {   // yazıdan öğrenci(ler), sayı, tarih, konu, dönem, haftalık saat, adı geçen dersler
    const n = ' ' + eeNorm(String(metin).replace(/['’`´][A-Za-zÇĞİÖŞÜçğıöşü]+/g, '')).replace(/[^a-z0-9.:/\-\s]/g, ' ').replace(/\s+/g, ' ') + ' ';   // "YILMAZ'ın" → yilmaz
    const ogr = OGR.filter(o => { const a = eeNorm(o.ad).replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim(); return a.split(' ').length >= 2 && n.includes(' ' + a + ' '); });
    const nolu = [...String(metin).matchAll(/(?:okul\s*(?:no|numaras[ıi])|öğrenci\s*no)\s*[:.]?\s*(\d{1,6})/gi)].map(m => m[1]);
    nolu.forEach(no => { const o = OGR.find(x => String(x.no) === no); if (o && !ogr.includes(o)) ogr.push(o); });
    const satir = re => { const m = String(metin).match(re); return m ? m[1].replace(/\s+/g, ' ').trim() : ''; };
    const tarihler = [...String(metin).matchAll(/\b(\d{1,2})[./](\d{1,2})[./](\d{4})\b/g)].map(m => eeTarih(m[0]));
    const aralik = String(metin).match(/(\d{1,2}[./]\d{1,2}[./]\d{4})\s*(?:[-–]|ile|ila|tarihinden)\s*(\d{1,2}[./]\d{1,2}[./]\d{4})/i);
    const itibaren = String(metin).match(/(\d{1,2}[./]\d{1,2}[./]\d{4})\s*tarihinden\s*itibaren/i);
    const yaziTarih = eeTarih(satir(/Tarih\s*:?\s*([0-9./]{8,10})/i)) || tarihler[0] || '';
    const haftalik = satir(/haftal[ıi]k\s*(\d{1,2})\s*(?:\(\w+\)\s*)?(?:ders\s*)?saat/i);
    const dersAdlari = new Set(); Object.values((PRG && PRG.siniflar) || {}).forEach(H => Object.values(H).forEach(h => { if (h && h.ders) dersAdlari.add(h.ders); }));
    const gecen = [...dersAdlari].filter(d => { const k = eeNorm(d).replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^(s|secmeli)\s+/, ''); return k.length >= 4 && n.includes(' ' + k + ' '); });
    return { ogr, sayi: satir(/Say[ıi]\s*:?\s*([^\n]{3,80}?)(?:\s{2,}|\n|Tarih|$)/i), konu: satir(/Konu\s*:?\s*([^\n]{3,120})/i), tarih: yaziTarih,
      bas: aralik ? eeTarih(aralik[1]) : itibaren ? eeTarih(itibaren[1]) : '', bit: aralik ? eeTarih(aralik[2]) : '', haftalik: haftalik ? +haftalik : 0, gecen };
  }
  function eeEkle(o, y) {
    const D = eeDersler(o.sinif), gecen = new Set((y && y.gecen) || []);
    const k = { id: uid(), no: o.no, ad: o.ad, sinif: o.sinif, sayi: (y && y.sayi) || '', konu: (y && y.konu) || '', tarih: (y && y.tarih) || '', bas: (y && y.bas) || '', bit: (y && y.bit) || '', haftalik: (y && y.haftalik) || 0,
      dersler: D.map(d => ({ ders: d.ders, saat: d.saat, ogretmen: d.ogretmen, sec: gecen.size ? gecen.has(d.ders) : true, evde: '' })), not: '', eklendi: new Date().toISOString().slice(0, 10) };
    const eski = EE.V.L.find(x => String(x.no) === String(o.no)); if (eski) Object.assign(eski, Object.fromEntries(Object.entries(k).filter(([a, v]) => a !== 'id' && (v || a === 'dersler')))); else EE.V.L.unshift(k);
    EE.ac = (eski || k).id; EE.degisti = true; return { k: eski || k, D, gecen: gecen.size };
  }
  async function eeYaziIsle(ad, metin) {
    const y = eeYaziCoz(metin);
    if (!y.ogr.length) { EE.bekleyen = y; eeCiz(); bilgi(`${ad}: yazıda okul listesindeki bir öğrencinin adı bulunamadı. Öğrenciyi aşağıdan elle seçin; yazıdan okunan sayı, tarih ve dönem o öğrenciye yazılır.`, 'kirmizi'); return; }
    const sonuc = y.ogr.map(o => eeEkle(o, y)); await eeKaydet(); eeCiz();
    bilgi(`${sonuc.map(s => `${s.k.ad} (${s.k.sinif})`).join(', ')} eklendi: ${sonuc.map(s => s.D.length).join('/')} ders sınıfın ders programından yazıldı${sonuc.some(s => s.gecen) ? '; yazıda adı geçen dersler seçili geldi' : ''}${y.bas ? `, eğitim ${tGos(y.bas)}${y.bit ? ' – ' + tGos(y.bit) : ' tarihinden itibaren'}` : ''}. Kontrol edip gerekirse düzeltin.`, 'yesil');
  }
  async function eeDosya(ev) { const t = ev.target; if (!t.dataset || !t.dataset.eedosya || !t.files.length) return; const f = t.files[0]; t.value = '';
    try { const R = await dosyaSatirlar(f); await eeYaziIsle(f.name, R.map(r => (Array.isArray(r) ? r : [r]).join(' ')).join('\n')); } catch (e) { uyar(`${f.name}: ${e.message || e}. Yazının metnini kopyalayıp "Yazının metnini yapıştır" ile girebilirsiniz.`); } }
  async function eeKaydet() { await yaz('evde:' + EE.yil, EE.V); EE.degisti = false; }
  function eeCiz() {
    const L = EE.V.L, ogrSec = `<select id="eeOgr" style="min-width:240px"><option value="">Öğrenci seçin…</option>${OGR.slice().sort((a, b) => sinifSira(a.sinif, b.sinif) || a.ad.localeCompare(b.ad, tr)).map(o => `<option value="${esc(o.no)}">${esc(o.sinif)} · ${esc(o.no)} · ${esc(o.ad)}</option>`).join('')}</select>`;
    kok.innerHTML = bas('Evde Eğitim Alan Öğrenciler', `${esc(EE.yil)} · resmî yazıdan öğrenci, aldığı dersler ve öğretmenleri · yalnız idare görür`, `${L.length ? '<button class="ikincil" data-eex="yazdirHepsi">Listeyi yazdır</button>' : ''}`) +
      `<div class="kart"><b style="font-size:15px">Resmî yazıyı yükleyin</b><div class="soluk kucuk" style="margin:4px 0 10px">İlçe millî eğitimden gelen evde eğitim yazısını (PDF ya da Word) seçin. Atlas yazıdaki öğrenciyi okul listesinden bulur, yazının sayısını, tarihini ve eğitim dönemini alır; öğrencinin aldığı dersleri, haftalık saatlerini ve öğretmenlerini sınıfının ders programından yazar. Taranmış (resim) PDF okunamaz; o zaman metni yapıştırın ya da öğrenciyi elle seçin. Yazının kendisi saklanmaz.</div>
        <div class="dugmeler" style="justify-content:flex-start;margin:0;flex-wrap:wrap"><label class="birincil" style="cursor:pointer">Resmî yazı seç<input type="file" data-eedosya="1" accept=".pdf,.docx,.txt" hidden></label><button class="ikincil" data-eex="yapistir">Yazının metnini yapıştır</button></div>
        <div style="display:flex;gap:8px;align-items:center;margin-top:12px;flex-wrap:wrap"><span class="soluk kucuk">ya da elle:</span>${ogrSec}<button class="ikincil" data-eex="elle">Ekle</button></div><div id="idBilgi" class="id-bilgi"></div></div>
      ${L.length ? L.map(eeKart).join('') : '<div class="kart soluk">Henüz evde eğitim alan öğrenci eklenmedi.</div>'}`;
  }
  function eeKart(k) {
    const ac = EE.ac === k.id, secS = k.dersler.filter(d => d.sec), top = secS.reduce((t, d) => t + (+d.evde || d.saat), 0);
    const ust = `<button data-eeac="${esc(k.id)}" style="all:unset;cursor:pointer;display:flex;gap:10px;align-items:center;width:100%"><b style="font-size:15px">${esc(k.ad)}</b><span class="soluk">${esc(k.sinif)} · ${esc(k.no)}</span><span class="soluk kucuk" style="margin-left:auto">${k.bas ? esc(tGos(k.bas)) + (k.bit ? ' – ' + esc(tGos(k.bit)) : ' →') : 'dönem girilmedi'} · ${secS.length} ders${ac ? '' : ' ›'}</span></button>`;
    if (!ac) return `<div class="kart">${ust}</div>`;
    const alan = (a, et, tip) => `<label>${et}<input ${tip ? `type="${tip}"` : ''} data-eealan="${esc(k.id)}|${a}" value="${esc(k[a] || '')}"></label>`;
    return `<div class="kart" style="border-color:rgba(34,232,255,.45)">${ust}
      <div class="id-form" style="margin-top:12px">${alan('sayi', 'Yazının sayısı')}${alan('tarih', 'Yazının tarihi', 'date')}${alan('konu', 'Konu')}${alan('bas', 'Evde eğitim başlangıcı', 'date')}${alan('bit', 'Bitişi', 'date')}${alan('haftalik', 'Yazıdaki haftalık ders saati', 'number')}</div>
      <span class="id-et">Aldığı dersler (sınıfının ders programından) · evde eğitimde verilecekleri işaretleyin</span>
      <div style="overflow-x:auto"><table class="id-tablo" style="width:100%;border-collapse:collapse;font-size:14px"><thead><tr><th style="text-align:left;padding:6px">✓</th><th style="text-align:left;padding:6px">Ders</th><th style="padding:6px">Okulda haftalık</th><th style="padding:6px">Evde haftalık</th><th style="text-align:left;padding:6px">Öğretmen</th></tr></thead><tbody>
      ${k.dersler.map((d, i) => `<tr style="border-top:1px solid rgba(255,255,255,.08);${d.sec ? '' : 'opacity:.45'}"><td style="padding:6px"><button class="nb-cins ${d.sec ? 'k' : ''}" data-eesec="${esc(k.id)}|${i}" aria-label="${esc(d.ders)} seç" style="min-width:26px">${d.sec ? '✓' : ''}</button></td><td style="padding:6px">${esc(d.ders)}</td><td style="padding:6px;text-align:center">${d.saat}</td><td style="padding:6px;text-align:center"><input type="number" min="0" max="10" data-eeevde="${esc(k.id)}|${i}" value="${esc(d.evde)}" placeholder="${d.saat}" style="width:64px;text-align:center"></td><td style="padding:6px">${esc(d.ogretmen.map(o => C.baslik(o)).join(', '))}</td></tr>`).join('') || `<tr><td colspan="5" class="soluk" style="padding:8px">${esc(k.sinif)} için ders programında ders bulunamadı.</td></tr>`}</tbody></table></div>
      <div class="soluk kucuk" style="margin-top:6px">Seçili ${secS.length} ders · evde haftalık toplam ${top} saat${k.haftalik ? ` · yazıdaki haftalık saat <b class="${top === +k.haftalik ? 'yesil' : 'turuncu'}">${k.haftalik}</b>` : ''}. "Evde haftalık" boşsa okuldaki saat sayılır.</div>
      <label style="display:block;margin-top:10px">Not <span class="soluk kucuk">(yalnız idare görür; sağlık bilgisi yazmayın)</span><textarea data-eenot="${esc(k.id)}" rows="2" style="width:100%">${esc(k.not || '')}</textarea></label>
      <div class="dugmeler" style="justify-content:flex-start;margin:10px 0 0;flex-wrap:wrap"><button class="birincil" data-eekaydet="1">Kaydet</button><button class="ikincil" data-eeyaz="${esc(k.id)}">Çizelgeyi yazdır</button><button class="ikincil" data-eeyenile="${esc(k.id)}">Dersleri programdan yeniden al</button><button class="ikincil" data-eesil="${esc(k.id)}" style="color:#ff6b6b">Sil</button></div></div>`;
  }
  function eeGirdi(ev) { const t = ev.target, d = t.dataset;
    if (d.eealan) { const [id, a] = d.eealan.split('|'), k = EE.V.L.find(x => x.id === id); if (k) { k[a] = a === 'haftalik' ? (+t.value || 0) : t.value; EE.degisti = true; } }
    if (d.eeevde) { const [id, i] = d.eeevde.split('|'), k = EE.V.L.find(x => x.id === id); if (k) { k.dersler[+i].evde = t.value; EE.degisti = true; } }
    if (d.eenot) { const k = EE.V.L.find(x => x.id === d.eenot); if (k) { k.not = t.value.slice(0, 1000); EE.degisti = true; } } }
  function eeBelge(L) {
    return dyBelgeKabuk('Evde eğitim çizelgesi', L.map(k => { const S = k.dersler.filter(d => d.sec);
      return `<section class="sy">${dyUst()}<h1>EVDE EĞİTİM HİZMETİ DERS VE ÖĞRETMEN ÇİZELGESİ</h1>
        <table><tbody><tr><th style="width:42mm;text-align:left">Öğrencinin adı soyadı</th><td>${esc(k.ad)}</td><th style="width:30mm;text-align:left">Sınıfı / No</th><td>${esc(k.sinif)} / ${esc(k.no)}</td></tr>
        <tr><th style="text-align:left">Dayanak yazı</th><td colspan="3">${k.tarih ? esc(tGos(k.tarih)) + ' tarihli ' : ''}${k.sayi ? esc(k.sayi) + ' sayılı ' : ''}yazı${k.konu ? ' · ' + esc(k.konu) : ''}</td></tr>
        <tr><th style="text-align:left">Evde eğitim süresi</th><td colspan="3">${k.bas ? esc(tGos(k.bas)) + (k.bit ? ' – ' + esc(tGos(k.bit)) : ' tarihinden itibaren') : ''}</td></tr></tbody></table>
        <table style="margin-top:5mm"><thead><tr><th style="width:8mm">#</th><th>Ders</th><th style="width:24mm">Okulda haftalık</th><th style="width:24mm">Evde haftalık</th><th>Görevlendirilen öğretmen</th><th style="width:30mm">İmza</th></tr></thead><tbody>
        ${S.map((d, i) => `<tr><td style="text-align:center">${i + 1}</td><td>${esc(d.ders)}</td><td style="text-align:center">${d.saat}</td><td style="text-align:center">${esc(d.evde || d.saat)}</td><td>${esc(d.ogretmen.map(o => C.baslik(o)).join(', '))}</td><td></td></tr>`).join('')}
        <tr><td></td><td><b>Toplam</b></td><td style="text-align:center"><b>${S.reduce((t, d) => t + d.saat, 0)}</b></td><td style="text-align:center"><b>${S.reduce((t, d) => t + (+d.evde || d.saat), 0)}</b></td><td colspan="2"></td></tr></tbody></table>
        <div class="imz"><div></div><div>${esc(MUDUR)}<br>Okul Müdürü</div></div></section>`; }).join(''), false);
  }
  async function eeTik(ev) {
    const b = ev.target.closest('button'); if (!b) return false; const d = b.dataset;
    if (d.eeac) { EE.ac = EE.ac === d.eeac ? '' : d.eeac; eeCiz(); return true; }
    if (d.eex === 'elle') { const no = (kok.querySelector('#eeOgr') || {}).value, o = OGR.find(x => String(x.no) === String(no)); if (!o) { bilgi('Önce öğrenciyi seçin.', 'kirmizi'); return true; }
      const r = eeEkle(o, EE.bekleyen || null); EE.bekleyen = null; await eeKaydet(); eeCiz(); bilgi(`${o.ad} eklendi; ${r.D.length} ders sınıfının ders programından yazıldı.`, 'yesil'); return true; }
    if (d.eex === 'yapistir') { C.pencereAc(`<h2 style="margin-top:0">Yazının metnini yapıştırın</h2><div class="soluk kucuk" style="margin-bottom:8px">PDF'i açıp metnin tamamını seçin (Ctrl+A), kopyalayın ve buraya yapıştırın.</div><textarea id="eeYap" rows="12" style="width:100%;box-sizing:border-box" data-bicim="yok"></textarea><div class="dugmeler"><button class="birincil" id="eeYapOk">Oku</button></div>`);
      document.getElementById('eeYapOk').onclick = async () => { const t = document.getElementById('eeYap').value; if (!t.trim()) return; C.pencereKapat(); await eeYaziIsle('Yapıştırılan yazı', t); }; return true; }
    if (d.eesec) { const [id, i] = d.eesec.split('|'), k = EE.V.L.find(x => x.id === id); if (k) { k.dersler[+i].sec = !k.dersler[+i].sec; EE.degisti = true; eeCiz(); } return true; }
    if (d.eekaydet) { try { await eeKaydet(); bilgi('Kaydedildi.', 'yesil'); } catch (e) { bilgi('Kaydedilemedi: ' + C.hataYaz(e), 'kirmizi'); } return true; }
    if (d.eeyenile) { const k = EE.V.L.find(x => x.id === d.eeyenile); if (!k) return true; const eski = new Map(k.dersler.map(x => [x.ders, x])); k.dersler = eeDersler(k.sinif).map(x => ({ ...x, sec: eski.has(x.ders) ? eski.get(x.ders).sec : true, evde: eski.has(x.ders) ? eski.get(x.ders).evde : '' })); EE.degisti = true; eeCiz(); bilgi('Dersler güncel ders programından yeniden alındı. Kaydet\'e basmayı unutmayın.', 'yesil'); return true; }
    if (d.eesil) { const k = EE.V.L.find(x => x.id === d.eesil); if (!k || !await onayla(`${k.ad} evde eğitim listesinden silinsin mi?`)) return true; EE.V.L = EE.V.L.filter(x => x !== k); await eeKaydet(); eeCiz(); return true; }
    if (d.eeyaz) { const k = EE.V.L.find(x => x.id === d.eeyaz); if (k) C.belgeOnizle(eeBelge([k]), 'Evde eğitim · ' + k.ad, false); return true; }
    if (d.eex === 'yazdirHepsi') { C.belgeOnizle(eeBelge(EE.V.L), 'Evde eğitim alan öğrenciler', false); return true; }
    return false;
  }

  // ================================================================ 13) OKUL SİTESİ İÇERİKLERİ (27 Kasım 2026)
  // Okul sitesindeki duyuru, etkinlik takvimi, sayılar, müdür mesajı, kadro, rehberlik, kayıt, yerleşim, kulüp, mezun ve okul aile birliği bölümleri.
  // Tablo: umal_site_icerik (yazma yalnız bas/yonetici). İçeriği olmayan bölüm sitede görünmez.
  const SI_TUR = {
    duyuru: { ad: 'Duyurular', alt: 'Sitede en yeni 8 duyuru görünür', alan: [['baslik', 'Duyuru başlığı', 160], ['tarih', 'Tarih'], ['metin', 'Duyuru metni (isteğe bağlı)', 4000]] },
    etkinlik: { ad: 'Etkinlik takvimi', alt: 'Yaklaşan etkinlikler tarih sırasıyla, geçmiş son 4 etkinlik soluk görünür', alan: [['baslik', 'Etkinlik adı', 160], ['tarih', 'Tarih'], ['metin', 'Yer, saat ya da kısa açıklama (isteğe bağlı)', 600]] },
    sayi: { ad: 'Sayılarla okulumuz', alt: 'Sitede büyük rakamlarla görünür', alan: [['deger', 'Sayı (ör. 1965, 1.120, %98)', 40], ['baslik', 'Açıklama (ör. Öğrenci sayısı)', 80]] },
    kadro: { ad: 'Yönetim kadrosu', alt: 'Müdür ve müdür yardımcıları', alan: [['baslik', 'Ad soyad', 80], ['deger', 'Görevi (ör. Müdür Yardımcısı)', 80]] },
    ogretmen: { ad: 'Eğitim kadrosu', alt: 'Öğretmenler; sitede branşlarına göre gruplanır', alan: [['baslik', 'Ad soyad', 80], ['deger', 'Branş (ör. Matematik)', 80]] },
    yerlesim: { ad: 'Üniversite yerleşimleri', alt: 'Yıllara göre yükseköğretim yerleşimleri', alan: [['baslik', 'Yıl (ör. 2026)', 10], ['deger', 'Yerleşen (ör. 214 öğrenci)', 80], ['metin', 'Öne çıkan üniversite ve bölümler (isteğe bağlı)', 1000]] },
    kulup: { ad: 'Kulüpler', alt: 'Öğrenci kulüpleri ve sosyal etkinlikler', alan: [['baslik', 'Kulüp adı', 120], ['metin', 'Kısa tanıtım (isteğe bağlı)', 600]] },
    mezun: { ad: 'Mezunlar', alt: 'Mezunlarımıza duyurular', alan: [['baslik', 'Başlık', 160], ['tarih', 'Tarih'], ['metin', 'Metin (isteğe bağlı)', 4000]] },
    oab: { ad: 'Okul aile birliği', alt: 'Genel kurul, rapor ve duyurular', alan: [['baslik', 'Başlık', 160], ['tarih', 'Tarih'], ['metin', 'Metin (isteğe bağlı)', 4000]] },
    sayfa: { ad: 'Sayfalar', alt: 'Müdür mesajı, rehberlik servisi, kayıt ve nakil' } };
  const SI_SAYFA = [['mudur', 'Okul müdürümüzün mesajı', 'Sitede "Okul Müdürümüzün Mesajı" başlığıyla, altında müdürün adıyla görünür.'], ['rehberlik', 'Rehberlik servisi', 'Rehberlik servisinin tanıtımı, görüşme saatleri, veli bilgilendirmeleri.'], ['kayit', 'Kayıt ve nakil', '9. sınıf kayıt dönemi, nakil işlemleri, istenen belgeler.']];
  const SI = { L: [], tur: 'duyuru', duz: '', f: {}, degisti: false };
  const siBugun = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  async function siteIcerik() {
    kok.innerHTML = '<div class="soluk">Yükleniyor…</div>';
    const { data, error } = await C.sb.from('umal_site_icerik').select('*').order('sira').order('tarih', { ascending: false });
    if (error) { kok.innerHTML = bas('Okul İnternet Sitesi') + `<div class="kart">${/umal_site_icerik|relation|does not exist|schema cache/i.test(error.message || '') ? 'Bu bölüm için veritabanı kurulumu gerekiyor: <b>veritabani/sql/20261127070000_umal_site_icerik.sql</b> dosyası Supabase SQL düzenleyicisinde bir kez çalıştırılmalı.' : esc(C.hataYaz(error))}</div>`; return; }
    SI.L = data || []; SI.f = { tarih: siBugun() }; siCiz();
  }
  function siCiz() {
    const T = SI_TUR[SI.tur], L = SI.L.filter(x => x.tur === SI.tur); if (SI.tur === 'ogretmen') L.sort((a, b) => (a.deger || '').localeCompare(b.deger || '', tr) || a.baslik.localeCompare(b.baslik, tr));
    if (SI.tur === 'video') { vdCiz(); return; }
    const cip = siCipler();
    let ic = '';
    if (SI.tur === 'sayfa') {
      ic = SI_SAYFA.map(([k, ad, alt]) => { const x = SI.L.find(y => y.tur === 'sayfa' && y.baslik === k) || {}; return `<div class="kart"><b style="font-size:15px">${ad}</b><div class="soluk kucuk" style="margin:3px 0 8px">${alt}${x.guncel ? ' · son güncelleme ' + esc(new Date(x.guncel).toLocaleDateString('tr-TR')) : ''}</div>
        ${k === 'mudur' ? `<label class="soluk kucuk" style="display:block;margin-bottom:8px">Müdürün adı soyadı<input data-sisayfaad="${k}" value="${esc(x.deger != null ? x.deger : MUDUR)}" maxlength="80" style="display:block;width:100%;margin-top:4px"></label>` : ''}
        <textarea data-sisayfa="${k}" rows="8" maxlength="8000" style="width:100%" placeholder="Paragrafları boş satırla ayırın.">${esc(x.metin || '')}</textarea>
        <div class="dugmeler" style="justify-content:flex-start;margin:8px 0 0"><button class="birincil" data-sisayfakaydet="${k}">Kaydet</button>${x.id ? `<button class="ikincil" data-sisayfagoster="${k}">${x.yayinda ? 'Sitede gizle' : 'Sitede göster'}</button><span class="soluk kucuk">${x.yayinda ? 'Sitede görünüyor' : 'Gizli'}</span>` : '<span class="soluk kucuk">Henüz yazılmadı; sitede görünmüyor.</span>'}</div></div>`; }).join('');
    } else {
      const duz = SI.duz ? SI.L.find(x => x.id === SI.duz) : null;
      const aktar = ['kadro', 'ogretmen'].includes(SI.tur) ? `<div class="kart"><b style="font-size:15px">Ders programından aktar</b><div class="soluk kucuk" style="margin:3px 0 8px">Öğretmenler ders programından branşlarıyla (en çok girdikleri ders) eklenir. Okul müdürü eklenir; panelde İdare yetkisi olanlar <b>gizli</b> olarak "Müdür Yardımcısı" diye eklenir, kontrol edip doğru olanları yayınlayın. Listede zaten olanlar tekrar eklenmez.</div><button class="birincil" data-six="aktar">Aktar</button></div>` : '';
      ic = aktar + `<div class="kart"><b style="font-size:15px">${duz ? 'Düzenle' : 'Yeni ekle'}</b><div class="soluk kucuk" style="margin:3px 0 8px">${T.alt}</div><div class="id-form">
        ${T.alan.map(([a, et, uz]) => a === 'metin' ? `<label class="genis">${et}<textarea data-sialan="metin" rows="3" maxlength="${uz}">${esc(SI.f.metin || '')}</textarea></label>` : a === 'tarih' ? `<label>${et}<input type="date" data-sialan="tarih" value="${esc(SI.f.tarih || '')}"></label>` : `<label>${et}<input data-sialan="${a}" maxlength="${uz}" value="${esc(SI.f[a] || '')}"></label>`).join('')}</div>
        <div class="dugmeler" style="justify-content:flex-start;margin:12px 0 0"><button class="birincil" data-six="kaydet">${duz ? 'Değişikliği kaydet' : 'Ekle ve yayınla'}</button>${duz ? '<button class="ikincil" data-six="vazgec">Vazgeç</button>' : ''}</div></div>
        ${L.map((x, i) => `<div class="kart" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;${x.yayinda ? '' : 'opacity:.6'}${SI.duz === x.id ? ';border-color:rgba(255,212,59,.6)' : ''}">
          <div style="flex:1;min-width:200px">${x.tarih ? `<span class="soluk kucuk">${esc(new Date(x.tarih + 'T12:00').toLocaleDateString('tr-TR'))}</span> ` : ''}${x.deger && SI.tur === 'sayi' ? `<b style="color:#ffd43b;font-size:18px;margin-right:6px">${esc(x.deger)}</b>` : ''}<b style="font-size:15px">${esc(x.baslik)}</b>${x.deger && SI.tur !== 'sayi' ? ` <span class="soluk">· ${esc(x.deger)}</span>` : ''}
            ${x.metin ? `<div class="soluk kucuk" style="margin-top:3px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;white-space:pre-wrap">${esc(x.metin)}</div>` : ''}<div class="soluk kucuk" style="margin-top:3px">${x.yayinda ? 'Sitede görünüyor' : 'Gizli'}</div></div>
          <div class="dugmeler" style="margin:0">${['duyuru', 'etkinlik', 'mezun', 'oab', 'yerlesim', 'ogretmen'].includes(SI.tur) ? '' : `<button class="ikincil" data-siyukari="${x.id}" ${i ? '' : 'disabled'} aria-label="Yukarı taşı">↑</button><button class="ikincil" data-siasagi="${x.id}" ${i < L.length - 1 ? '' : 'disabled'} aria-label="Aşağı taşı">↓</button>`}
            <button class="ikincil" data-siduz="${x.id}">Düzenle</button><button class="ikincil" data-sigoster="${x.id}">${x.yayinda ? 'Gizle' : 'Yayınla'}</button><button class="ikincil" data-sisil="${x.id}" style="color:#ff6b6b">Sil</button></div></div>`).join('') || '<div class="kart soluk">Bu bölümde henüz içerik yok; sitede görünmüyor.</div>'}`;
    }
    kok.innerHTML = bas('Okul İnternet Sitesi', 'Okul sitesindeki bölümler · yalnız idare yazar · boş bölüm sitede görünmez', '<a class="ikincil" href="okul/" target="_blank" rel="noopener" style="text-decoration:none">Sitede gör</a>') +
      `<div class="kart"><div class="cipler">${cip}</div><div id="idBilgi" class="id-bilgi"></div></div>${ic}`;
  }
  function siCipler() { return Object.entries(SI_TUR).map(([k, v]) => `<button class="cip ${SI.tur === k ? 'secili' : ''}" data-situr="${k}">${v.ad}${k !== 'sayfa' ? ' · ' + SI.L.filter(x => x.tur === k).length : ''}</button>`).join('') + `<button class="cip ${SI.tur === 'video' ? 'secili' : ''}" data-situr="video">Videolar${VD.yuklendi ? ' · ' + VD.L.length : ''}</button>`; }
  function siGirdi(ev) { if (SI.tur === 'video') return vdGirdi(ev); const t = ev.target; if (t.dataset.sialan) { SI.f[t.dataset.sialan] = t.value; SI.degisti = true; } if (t.dataset.sisayfa || t.dataset.sisayfaad) SI.degisti = true; }
  async function siGuncelle(id, alan) { const { error } = await C.sb.from('umal_site_icerik').update({ ...alan, guncel: new Date().toISOString(), ekleyen: C.eposta }).eq('id', id); if (error) throw error; Object.assign(SI.L.find(x => x.id === id) || {}, alan, { guncel: new Date().toISOString() }); }
  async function siTik(ev) {
    const b = ev.target.closest('button'); if (!b) return false; const d = b.dataset;
    try {
      if (d.situr) { if (SI.degisti && !await onayla('Kaydedilmemiş değişiklik var. Yine de geçilsin mi?')) return true; SI.tur = d.situr; SI.duz = ''; SI.f = { tarih: siBugun() }; SI.degisti = false;
        if (SI.tur === 'video' && !VD.yuklendi) { const { data, error } = await C.sb.from('umal_site_video').select('*').order('sira').order('tarih', { ascending: false }); if (error) throw error; VD.L = data || []; VD.yuklendi = true; }
        siCiz(); return true; }
      if (SI.tur === 'video') return vdTik(ev);
      if (d.six === 'aktar') {
        const var_ = new Set(SI.L.filter(x => x.tur === 'ogretmen' || x.tur === 'kadro').map(x => x.tur + '|' + x.baslik.toLocaleLowerCase('tr')));
        const yeni = [], ekle = (tur, baslik, deger, yayinda) => { const k = tur + '|' + baslik.toLocaleLowerCase('tr'); if (!baslik || var_.has(k)) return; var_.add(k); yeni.push({ tur, baslik: baslik.slice(0, 160), deger: (deger || '').slice(0, 160) || null, yayinda, sira: 0, ekleyen: C.eposta }); };
        ekle('kadro', MUDUR, 'Okul Müdürü', true);
        let myNot = '';
        try { const [y, o] = await Promise.all([C.sb.from('umal_yoneticiler').select('eposta,rol'), C.sb.from('umal_ogretmenler').select('eposta,ad')]);
          if (y.error || o.error) throw (y.error || o.error); const ad = new Map((o.data || []).map(x => [x.eposta, x.ad]));
          (y.data || []).filter(x => x.rol === 'yonetici').forEach(x => { const a = ad.get(x.eposta); if (a && a.toLocaleLowerCase('tr') !== MUDUR.toLocaleLowerCase('tr')) ekle('kadro', a, 'Müdür Yardımcısı', false); });
        } catch (e) { myNot = ' Müdür yardımcıları yetki listesinden okunamadı; elle ekleyin.'; }
        const P = ogretmenler(); P.forEach(t => ekle('ogretmen', t.ad, zmBrans(t.brans), true));
        if (!P.length) myNot += ' Ders programı bulunamadı; öğretmenler eklenemedi.';
        if (!yeni.length) { bilgi('Eklenecek yeni kişi yok; hepsi listede.' + myNot, myNot ? 'kirmizi' : 'yesil'); return true; }
        const { data, error } = await C.sb.from('umal_site_icerik').insert(yeni).select(); if (error) throw error;
        SI.L = SI.L.concat(data || []); siCiz();
        const nO = yeni.filter(x => x.tur === 'ogretmen').length, nK = yeni.filter(x => x.tur === 'kadro').length;
        bilgi(`${nO} öğretmen ve ${nK} yönetici eklendi.${yeni.some(x => !x.yayinda) ? ' Müdür yardımcısı olarak eklenenler gizli; Yönetim kadrosu sekmesinde kontrol edip yayınlayın.' : ''}${myNot}`, 'yesil'); return true;
      }
      if (d.six === 'vazgec') { SI.duz = ''; SI.f = { tarih: siBugun() }; SI.degisti = false; siCiz(); return true; }
      if (d.six === 'kaydet') {
        const T = SI_TUR[SI.tur], f = SI.f, kay = {};
        for (const [a, et, uz] of T.alan) { const v = String(f[a] || '').trim(); kay[a] = v ? (uz ? v.slice(0, uz) : v) : null; }
        if (!kay.baslik) { bilgi(T.alan.find(x => x[0] === 'baslik')[1] + ' boş olamaz.', 'kirmizi'); return true; }
        if (SI.tur === 'etkinlik' && !kay.tarih) { bilgi('Etkinliğin tarihini seçin.', 'kirmizi'); return true; }
        if (SI.tur === 'sayi' && !kay.deger) { bilgi('Sayıyı yazın.', 'kirmizi'); return true; }
        if (SI.duz) { await siGuncelle(SI.duz, kay); bilgi('Kaydedildi.', 'yesil'); }
        else { const sira = SI.L.filter(x => x.tur === SI.tur).length; const { data, error } = await C.sb.from('umal_site_icerik').insert({ tur: SI.tur, ...kay, sira, ekleyen: C.eposta }).select().single(); if (error) throw error; SI.L.push(data); }
        const yeni = !SI.duz; SI.duz = ''; SI.f = { tarih: siBugun() }; SI.degisti = false; siCiz(); bilgi(yeni ? 'Eklendi; okul sitesinde görünüyor.' : 'Kaydedildi.', 'yesil'); return true;
      }
      if (d.siduz) { const x = SI.L.find(y => y.id === d.siduz); SI.duz = x.id; SI.f = { baslik: x.baslik, metin: x.metin || '', deger: x.deger || '', tarih: x.tarih || '' }; siCiz(); kok.querySelector('[data-sialan]').focus(); return true; }
      if (d.sigoster) { const x = SI.L.find(y => y.id === d.sigoster); await siGuncelle(x.id, { yayinda: !x.yayinda }); siCiz(); bilgi(x.yayinda ? 'Sitede yeniden görünüyor.' : 'Sitede gizlendi.', 'yesil'); return true; }
      if (d.sisil) { const x = SI.L.find(y => y.id === d.sisil); if (!await onayla(`"${x.baslik}" silinsin mi? Bu işlem geri alınamaz.`)) return true;
        const { error } = await C.sb.from('umal_site_icerik').delete().eq('id', x.id); if (error) throw error; SI.L = SI.L.filter(y => y.id !== x.id); if (SI.duz === x.id) { SI.duz = ''; SI.f = { tarih: siBugun() }; } siCiz(); bilgi('Silindi.', 'yesil'); return true; }
      if (d.siyukari || d.siasagi) { const L = SI.L.filter(x => x.tur === SI.tur), i = L.findIndex(x => x.id === (d.siyukari || d.siasagi)), j = d.siyukari ? i - 1 : i + 1; [L[i], L[j]] = [L[j], L[i]];
        for (let k = 0; k < L.length; k++) if (L[k].sira !== k) { const { error } = await C.sb.from('umal_site_icerik').update({ sira: k }).eq('id', L[k].id); if (error) throw error; L[k].sira = k; }
        SI.L = SI.L.filter(x => x.tur !== SI.tur).concat(L); siCiz(); return true; }
      if (d.sisayfakaydet) { const k = d.sisayfakaydet, metin = (kok.querySelector(`[data-sisayfa="${k}"]`).value || '').trim().slice(0, 8000), adG = kok.querySelector(`[data-sisayfaad="${k}"]`), deger = adG ? adG.value.trim().slice(0, 80) || null : null;
        const x = SI.L.find(y => y.tur === 'sayfa' && y.baslik === k);
        if (x) await siGuncelle(x.id, { metin: metin || null, deger });
        else { if (!metin) { bilgi('Önce metni yazın.', 'kirmizi'); return true; } const { data, error } = await C.sb.from('umal_site_icerik').insert({ tur: 'sayfa', baslik: k, metin, deger, ekleyen: C.eposta }).select().single(); if (error) throw error; SI.L.push(data); }
        SI.degisti = false; siCiz(); bilgi(metin ? 'Kaydedildi; okul sitesinde görünüyor.' : 'Metin boş bırakıldı; bölüm sitede görünmez.', 'yesil'); return true; }
      if (d.sisayfagoster) { const x = SI.L.find(y => y.tur === 'sayfa' && y.baslik === d.sisayfagoster); await siGuncelle(x.id, { yayinda: !x.yayinda }); siCiz(); bilgi(x.yayinda ? 'Sitede görünüyor.' : 'Sitede gizlendi.', 'yesil'); return true; }
    } catch (e) { bilgi('Kaydedilemedi: ' + C.hataYaz(e), 'kirmizi'); return true; }
    return false;
  }

  // ================================================================ 12) SİTE VİDEOLARI (27 Kasım 2026)
  // Video YouTube'a yüklenir, linki buraya yapıştırılır; okul sitesinin Videolar bölümünde görünür. Tablo: umal_site_video (yazma yalnız bas/yonetici).
  const VD = { L: [], on: '', yuklendi: false };
  const vdKimlik = s => { s = String(s || '').trim(); const m = s.match(/(?:youtu\.be\/|[?&]v=|\/(?:shorts|embed|live|v)\/)([\w-]{11})/); return m ? m[1] : /^[\w-]{11}$/.test(s) ? s : ''; };
  const vdKapak = id => `https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg`;
  async function video() {
    kok.innerHTML = '<div class="soluk">Yükleniyor…</div>';
    const { data, error } = await C.sb.from('umal_site_video').select('*').order('sira').order('tarih', { ascending: false });
    if (error) { kok.innerHTML = bas('Site Videoları') + `<div class="kart">${/umal_site_video|relation|does not exist|schema cache/i.test(error.message || '') ? 'Bu bölüm için veritabanı kurulumu gerekiyor: <b>veritabani/sql/20261127060000_umal_site_video.sql</b> dosyası Supabase SQL düzenleyicisinde bir kez çalıştırılmalı.' : esc(C.hataYaz(error))}</div>`; return; }
    VD.L = data || []; VD.yuklendi = true; vdCiz();
  }
  function vdCiz() {
    const L = VD.L, on = VD.on;
    kok.innerHTML = (aktif === 'site' ? bas('Okul İnternet Sitesi', 'Okul sitesindeki bölümler · yalnız idare yazar · boş bölüm sitede görünmez', '<a class="ikincil" href="okul/#videolar" target="_blank" rel="noopener" style="text-decoration:none">Sitede gör</a>') + `<div class="kart"><div class="cipler">${siCipler()}</div></div>` : bas('Site Videoları', 'Okul sitesinin Videolar bölümü · yalnız idare ekler', '<a class="ikincil" href="okul/#videolar" target="_blank" rel="noopener" style="text-decoration:none">Sitede gör</a>')) +
      `<div class="kart"><b style="font-size:15px">Yeni video</b>
        <div class="soluk kucuk" style="margin:4px 0 10px">1) Videoyu YouTube'a yükleyin (telefondan YouTube uygulaması › + › Video). 2) Paylaş › Bağlantıyı kopyala. 3) Buraya yapıştırın, başlık yazın, Yayınla'ya basın.</div>
        <div class="id-form"><label class="genis">YouTube linki<input id="vdLink" placeholder="https://youtu.be/..." autocomplete="off" value="${esc(VD.link || '')}"></label>
          <label>Başlık<input id="vdBaslik" maxlength="120" placeholder="ör. 29 Ekim Cumhuriyet Bayramı töreni" value="${esc(VD.baslik || '')}"></label>
          <label>Kısa açıklama <span class="soluk kucuk">(isteğe bağlı)</span><input id="vdAciklama" maxlength="300" value="${esc(VD.aciklama || '')}"></label></div>
        ${on ? `<div style="display:flex;gap:14px;align-items:center;margin-top:12px"><img src="${vdKapak(on)}" alt="" style="width:160px;aspect-ratio:16/9;object-fit:cover;border-radius:10px"><span class="soluk kucuk">Video bulundu. Başlığı yazıp yayınlayabilirsiniz.</span></div>` : (VD.link ? '<div class="kucuk" style="margin-top:10px;color:#ff6b6b">Bu link bir YouTube videosu gibi görünmüyor. YouTube\'da Paylaş › Bağlantıyı kopyala ile alınan linki yapıştırın.</div>' : '')}
        <div class="dugmeler" style="justify-content:flex-start;margin:12px 0 0"><button class="birincil" data-vdx="ekle">Yayınla</button></div><div id="idBilgi" class="id-bilgi"></div></div>
      ${L.map((x, i) => `<div class="kart" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;${x.yayinda ? '' : 'opacity:.6'}">
        <a href="https://youtu.be/${esc(x.youtube)}" target="_blank" rel="noopener"><img src="${vdKapak(x.youtube)}" alt="" loading="lazy" style="width:140px;aspect-ratio:16/9;object-fit:cover;border-radius:10px;display:block"></a>
        <div style="flex:1;min-width:180px"><b style="font-size:15px">${esc(x.baslik)}</b>${x.aciklama ? `<div class="soluk kucuk">${esc(x.aciklama)}</div>` : ''}<div class="soluk kucuk" style="margin-top:4px">${x.yayinda ? 'Sitede görünüyor' : 'Gizli'} · ${esc(new Date(x.tarih).toLocaleDateString('tr-TR'))}${x.ekleyen ? ' · ' + esc(x.ekleyen) : ''}</div></div>
        <div class="dugmeler" style="margin:0"><button class="ikincil" data-vdyukari="${i}" ${i ? '' : 'disabled'} aria-label="Yukarı taşı">↑</button><button class="ikincil" data-vdasagi="${i}" ${i < L.length - 1 ? '' : 'disabled'} aria-label="Aşağı taşı">↓</button>
          <button class="ikincil" data-vdgoster="${i}">${x.yayinda ? 'Gizle' : 'Yayınla'}</button><button class="ikincil" data-vdsil="${i}" style="color:#ff6b6b">Sil</button></div></div>`).join('') || '<div class="kart soluk">Henüz eklenmiş video yok. Atlas klibi sitede her zaman görünür.</div>'}`;
  }
  function vdGirdi(ev) {
    const t = ev.target; if (!t.id) return;
    if (t.id === 'vdBaslik') VD.baslik = t.value; if (t.id === 'vdAciklama') VD.aciklama = t.value;
    if (t.id === 'vdLink') { VD.link = t.value; const yeni = vdKimlik(t.value); if (yeni !== VD.on || (!yeni && t.value)) { VD.on = yeni; vdCiz(); const g = kok.querySelector('#vdLink'); if (g) { g.focus(); g.setSelectionRange(g.value.length, g.value.length); } } }
  }
  async function vdSira(L) { for (let i = 0; i < L.length; i++) if (L[i].sira !== i) { const { error } = await C.sb.from('umal_site_video').update({ sira: i }).eq('id', L[i].id); if (error) throw error; L[i].sira = i; } }
  async function vdTik(ev) {
    const b = ev.target.closest('button'); if (!b) return false; const d = b.dataset;
    try {
      if (d.vdx === 'ekle') {
        const id = vdKimlik(VD.link), baslik = (VD.baslik || '').trim();
        if (!id) { bilgi('Önce YouTube linkini yapıştırın.', 'kirmizi'); return true; }
        if (baslik.length < 2) { bilgi('Videoya bir başlık yazın.', 'kirmizi'); kok.querySelector('#vdBaslik').focus(); return true; }
        if (VD.L.some(x => x.youtube === id) && !await onayla('Bu video zaten listede. Yine de eklensin mi?')) return true;
        const { data, error } = await C.sb.from('umal_site_video').insert({ youtube: id, baslik: baslik.slice(0, 120), aciklama: (VD.aciklama || '').trim().slice(0, 300) || null, sira: 0, ekleyen: C.eposta }).select().single();
        if (error) throw error;
        VD.L.unshift(data); await vdSira(VD.L); VD.link = VD.baslik = VD.aciklama = VD.on = ''; vdCiz(); bilgi('Video okul sitesinde yayında.', 'yesil'); return true;
      }
      if (d.vdyukari || d.vdasagi) { const i = +(d.vdyukari || d.vdasagi), j = d.vdyukari ? i - 1 : i + 1; [VD.L[i], VD.L[j]] = [VD.L[j], VD.L[i]]; await vdSira(VD.L); vdCiz(); return true; }
      if (d.vdgoster) { const x = VD.L[+d.vdgoster]; const { error } = await C.sb.from('umal_site_video').update({ yayinda: !x.yayinda }).eq('id', x.id); if (error) throw error; x.yayinda = !x.yayinda; vdCiz(); bilgi(x.yayinda ? 'Video sitede yeniden görünüyor.' : 'Video sitede gizlendi.', 'yesil'); return true; }
      if (d.vdsil) { const x = VD.L[+d.vdsil]; if (!await onayla(`"${x.baslik}" siteden kaldırılsın mı? (YouTube'daki video silinmez.)`)) return true;
        const { error } = await C.sb.from('umal_site_video').delete().eq('id', x.id); if (error) throw error; VD.L.splice(+d.vdsil, 1); vdCiz(); bilgi('Video siteden kaldırıldı.', 'yesil'); return true; }
    } catch (e) { bilgi('Kaydedilemedi: ' + C.hataYaz(e), 'kirmizi'); return true; }
    return false;
  }

  // ================================================================ 10) DYK PROGRAMI (26 Kasım 2026)
  // Hafta içi okul dersleri bittikten sonra yapılan destekleme ve yetiştirme kurslarının haftalık programı.
  // Saat dilimleri Evraklar › Ders Zaman Çizelgesi'ndeki DYK ayarından gelir (yoksa 15.00'ten 40 + 10 dk, 2 ders).
  // Veri: umal_idari 'dyk:<yıl>' → { K: [{ id, gun (0-4), dilim (1..n), ders, ogretmen, grup, salon }] }
  const DY_GUN = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma'], DY_KISA = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum'];
  const DY = { M: null, degisti: false, D: [], f: { ders: '', ogretmen: '', grup: '', salon: '', gun: [], dilim: [], saat: 2 }, sec: '', filtre: '', sek: 'program', ay: new Date().toISOString().slice(0, 7) };
  // öğretmenin ders programındaki günleri: o gün son dersi kaçıncı saat, okulun o günkü son dersi kaçıncı saat
  function dyOgrGunler(ad) {
    const G = new Map(), okulSon = {};
    for (const H of Object.values((PRG && PRG.siniflar) || {})) for (const [k, h] of Object.entries(H || {})) { const [g, sa] = k.split('-').map(Number); if (!(g >= 0 && g <= 4) || !sa) continue;
      okulSon[g] = Math.max(okulSon[g] || 0, sa); if ((h.ogretmen || []).includes(ad)) { const x = G.get(g) || { gun: g, son: 0, sayi: 0 }; x.son = Math.max(x.son, sa); x.sayi++; G.set(g, x); } }
    return [...G.values()].map(x => ({ ...x, okulSon: okulSon[x.gun], cikista: x.son >= okulSon[x.gun] })).sort((a, b) => (b.cikista - a.cikista) || (b.son - a.son) || (a.gun - b.gun));
  }
  const dyGunYazi = ad => { const L = dyOgrGunler(ad); if (!L.length) return ad ? 'Ders programında bu öğretmen bulunamadı.' : '';
    return 'Ders programına göre son dersi: ' + L.slice().sort((a, b) => a.gun - b.gun).map(x => `${DY_KISA[x.gun]} ${x.son}. saat${x.cikista ? ' (çıkışta okulda)' : ''}`).join(', '); };
  async function dyk() {
    kok.innerHTML = '<div class="soluk">Yükleniyor…</div>';
    try { DY.M = (await oku(`dyk:${egitimYili()}`)) || { K: [] }; } catch (e) { kok.innerHTML = bas('DYK Programı') + `<div class="kart">${kurulumHata(e)}</div>`; return; }
    let Z = null; try { Z = await oku(`evrak:zaman:${egitimYili()}`); } catch (e) {}
    const V = Object.assign(ZC_VAR(), Z || {}); V.dyk = 1; DY.D = zcDyk(V); if (!DY.D.length) DY.D = zcDyk(Object.assign(ZC_VAR(), { dyk: 1 }));
    const enCok = Math.max(0, ...DY.M.K.map(k => +k.dilim || 0)); for (let i = DY.D.length + 1; i <= enCok; i++) { const s = DY.D[DY.D.length - 1]; DY.D.push({ ad: `${i}. DERS`, g: s.c + 10, c: s.c + 10 + (s.c - s.g) }); }
    DY.degisti = false; DY.sec = ''; dyCiz();
  }
  const dySaat = n => { const d = DY.D[n - 1]; return d ? `${zcS(d.g)}–${zcS(d.c)}` : `${n}. ders`; };
  function dyCakisma() {   // aynı gün ve saatte aynı öğretmen ya da aynı derslik
    const C_ = new Set(), M = new Map();
    for (const k of DY.M.K) for (const [t, v] of [['o', k.ogretmen], ['s', k.salon]]) { if (!String(v || '').trim()) continue; const a = `${t}|${k.gun}|${k.dilim}|${dersAn(v)}`; if (M.has(a)) { C_.add(k.id); C_.add(M.get(a)); } else M.set(a, k.id); }
    return C_;
  }
  // DYK ek ders çizelgesi (26 Kasım 2026): ay seçilir; her öğretmen için programdaki DYK günleri tarih tarih kendiliğinden dolar.
  // Girilmeyen ders "girmedi" yapılır ya da saati değiştirilir; tatil günleri sütundan kapatılır. Kayıt: DY.M.E = { g: {tarih: {öğretmen: saat}}, t: {tarih: 1|0} }
  const DY_RESMI = ['10-29', '01-01', '04-23', '05-01', '05-19', '07-15'];   // sabit tarihli resmî tatiller (dinî bayramlar ve ara tatil elle işaretlenir)
  const dySekme = () => `<div class="id-adimlar">${[['program', 'Haftalık program'], ['ek', 'Ek ders çizelgesi'], ['atama', 'Öğrenci atama']].map(([k, ad]) => `<button data-dysek="${k}" ${DY.sek === k ? 'class="secili" style="border-color:#ffd43b;color:#ffe580"' : ''}>${ikon('dyk', 18)}${ad}</button>`).join('')}</div>`;
  const dyTatil = t => { const E = DY.M.E || {}, v = (E.t || {})[t]; return v === 1 || (v !== 0 && DY_RESMI.includes(t.slice(5))); };
  function dyAyGunleri(ay) { const [y, m] = ay.split('-').map(Number), G = []; for (let d = new Date(y, m - 1, 1, 12); d.getMonth() === m - 1; d.setDate(d.getDate() + 1)) { const w = (d.getDay() + 6) % 7; if (w < 5) G.push({ t: d.toISOString().slice(0, 10), w }); } return G; }
  function dyEkHesap(ay) {   // { G: [tarih], O: [{ad, plan:{t:n}, yap:{t:n}, P, Y}] }
    const G = dyAyGunleri(ay).filter(g => DY.M.K.some(k => k.ogretmen && +k.gun === g.w)), E = (DY.M.E || {}).g || {};
    const A = [...new Set(DY.M.K.map(k => k.ogretmen).filter(Boolean))].sort((a, b) => a.localeCompare(b, tr));
    const O = A.map(ad => { const plan = {}, yap = {}; let P = 0, Y = 0;
      for (const g of G) { const n = DY.M.K.filter(k => k.ogretmen === ad && +k.gun === g.w).length; if (!n) continue; const tat = dyTatil(g.t); plan[g.t] = tat ? 0 : n;
        const e = (E[g.t] || {})[ad]; yap[g.t] = tat ? 0 : (e == null ? n : +e); P += plan[g.t]; Y += yap[g.t]; }
      return { ad, plan, yap, P, Y }; });
    return { G, O };
  }
  function dyEkCiz() {
    const H = dyEkHesap(DY.ay), og = new Map(ogretmenler().map(o => [o.ad, o.brans])), tp = H.O.reduce((t, o) => t + o.Y, 0), tpp = H.O.reduce((t, o) => t + o.P, 0);
    kok.innerHTML = bas('DYK Programı', `${egitimYili()} · DYK ek ders çizelgesi`, '<button class="ikincil" data-dyx="ekexcel">Excel olarak indir</button><button class="birincil" data-dyx="ekyazdir">Çizelgeyi yazdır</button>') + dySekme() +
      `<div class="kart id-not">Seçilen ayda her öğretmenin DYK saatleri <b>haftalık programdan tarih tarih kendiliğinden</b> gelir. Öğretmen o gün girmediyse kutuya <b>0</b> yazın ya da eksik saati girin; tatil olan günü sütun başından <b>tatil</b> yapın (29 Ekim, 1 Ocak, 23 Nisan, 1 Mayıs, 19 Mayıs, 15 Temmuz kendiliğinden tatildir). Değişiklikler kendiliğinden kaydedilir.</div>
      <div class="kart"><div class="id-satir" style="gap:10px;flex-wrap:wrap"><label style="margin:0">Ay<input type="month" data-dyay="1" value="${esc(DY.ay)}"></label>
        <span class="soluk">Planlanan <b>${tpp}</b> saat · Yapılan <b style="color:#4ade80">${tp}</b> saat${tpp - tp ? ` · Girilmeyen <b style="color:#fca5a5">${tpp - tp}</b> saat` : ''}</span></div><div id="idBilgi" class="id-bilgi"></div>
      ${H.G.length && H.O.length ? `<div style="overflow-x:auto;margin-top:10px"><table class="liste" style="min-width:${300 + H.G.length * 62}px"><thead><tr><th style="position:sticky;left:0;background:#13213a;min-width:170px">Öğretmen</th><th style="text-align:center">Plan</th><th style="text-align:center">Yapılan</th>
        ${H.G.map(g => { const tat = dyTatil(g.t); return `<th style="text-align:center;min-width:56px;${tat ? 'background:rgba(148,163,184,.15)' : ''}">${g.t.slice(8)}.${g.t.slice(5, 7)}<div class="soluk kucuk">${DY_KISA[g.w]}</div><button class="bag kucuk" data-dytatil="${g.t}" style="padding:0">${tat ? 'tatil ✓' : 'tatil'}</button></th>`; }).join('')}
        </tr></thead><tbody>
        ${H.O.map(o => `<tr><td style="position:sticky;left:0;background:#13213a"><b>${esc(C.baslik(o.ad))}</b><div class="soluk kucuk">${esc(og.get(o.ad) ? zmBrans(og.get(o.ad)) : '')}</div></td><td style="text-align:center">${o.P}</td><td style="text-align:center;${o.Y < o.P ? 'color:#fca5a5' : 'color:#4ade80'}"><b>${o.Y}</b></td>
          ${H.G.map(g => { if (!(g.t in o.plan)) return '<td></td>'; const tat = dyTatil(g.t); if (tat) return '<td style="text-align:center;background:rgba(148,163,184,.1)" class="soluk">T</td>';
            const n = o.plan[g.t], y = o.yap[g.t], fark = y !== n; return `<td style="text-align:center;${y === 0 ? 'background:rgba(239,68,68,.15)' : fark ? 'background:rgba(255,212,59,.13)' : ''}"><input type="number" min="0" max="12" data-dyek="${g.t}|${esc(o.ad)}" value="${y}" style="width:48px;text-align:center;padding:4px" title="Plan: ${n} saat"></td>`; }).join('')}
          </tr>`).join('')}</tbody></table></div>
        <div class="soluk kucuk" style="margin-top:8px">Kırmızı: girmedi (0) · sarı: plandan farklı saat · T: tatil</div>` : '<div class="soluk" style="margin-top:10px">Bu ay için programda DYK dersi yok. Önce "Haftalık program" sekmesinden kursları ekleyin.</div>'}</div>`;
  }
  let dyEkZam = 0;
  const dyEkKaydet = () => { clearTimeout(dyEkZam); dyEkZam = setTimeout(async () => { try { await dyKaydet(); if (DY.sek === 'ek') { const f = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.dyek : null; dyCiz(); if (f) { const i = [...kok.querySelectorAll('[data-dyek]')].find(x => x.dataset.dyek === f); if (i) i.focus(); } } bilgi('Kaydedildi.', 'yesil'); } catch (e) { bilgi('Kaydedilemedi: ' + C.hataYaz(e), 'kirmizi'); } }, 900); };
  function dyEkBelge() {
    const H = dyEkHesap(DY.ay), og = new Map(ogretmenler().map(o => [o.ad, o.brans])), [y, m] = DY.ay.split('-'), AY = ['OCAK', 'ŞUBAT', 'MART', 'NİSAN', 'MAYIS', 'HAZİRAN', 'TEMMUZ', 'AĞUSTOS', 'EYLÜL', 'EKİM', 'KASIM', 'ARALIK'][+m - 1];
    const sat = H.O.map((o, i) => { const gir = H.G.filter(g => g.t in o.plan && !dyTatil(g.t) && o.yap[g.t] < o.plan[g.t]).map(g => `${g.t.slice(8)}.${g.t.slice(5, 7)}${o.yap[g.t] ? ` (${o.yap[g.t]}/${o.plan[g.t]})` : ''}`);
      return `<tr><td class="c">${i + 1}</td><td>${esc(C.baslik(o.ad))}</td><td>${esc(og.get(o.ad) ? zmBrans(og.get(o.ad)) : '')}</td>${H.G.map(g => `<td class="c ${dyTatil(g.t) ? 'tt' : ''}">${g.t in o.plan ? (dyTatil(g.t) ? 'T' : o.yap[g.t]) : ''}</td>`).join('')}<td class="c">${o.P}</td><td class="c"><b>${o.Y}</b></td><td class="gy">${esc(gir.join(', '))}</td><td></td></tr>`; }).join('');
    return dyBelgeKabuk('DYK ek ders çizelgesi', `<section class="sy">${dyUst()}<h1>${y} ${AY} AYI DESTEKLEME VE YETİŞTİRME KURSU EK DERS ÇİZELGESİ</h1>
      <style>td.c{text-align:center}td.tt{background:#eceff4;color:#777}td.gy{font-size:8pt}th{font-size:8.5pt;padding:1.4mm}td{padding:1.2mm 1.4mm;vertical-align:middle}</style>
      <table><thead><tr><th>#</th><th>Adı soyadı</th><th>Branşı</th>${H.G.map(g => `<th>${g.t.slice(8)}.${g.t.slice(5, 7)}<br>${DY_KISA[g.w]}</th>`).join('')}<th>Plan</th><th>Yapılan</th><th>Girilmeyen günler</th><th style="width:22mm">İmza</th></tr></thead><tbody>${sat}
      <tr><td colspan="${3 + H.G.length}" style="text-align:right"><b>Toplam</b></td><td class="c"><b>${H.O.reduce((t, o) => t + o.P, 0)}</b></td><td class="c"><b>${H.O.reduce((t, o) => t + o.Y, 0)}</b></td><td colspan="2"></td></tr></tbody></table>
      <div style="font-size:8.5pt;margin-top:2mm">T: tatil · Sayılar o gün yapılan DYK ders saatidir.</div><div class="imz"><div>Düzenleyen<br><br>Adı soyadı, imza</div><div>${esc(MUDUR)}<br>Okul Müdürü</div></div></section>`, true);
  }
  function dyCiz() {
    if (DY.sek === 'ek') return dyEkCiz();
    if (DY.sek === 'atama') return dyAtaCiz();
    const K = DY.M.K, F = DY.f, O = ogretmenler(), cak = dyCakisma(), fl = norm(DY.filtre);
    const og = new Map(); for (const k of K) if (k.ogretmen) og.set(k.ogretmen, (og.get(k.ogretmen) || 0) + 1);
    const goster = k => !fl || norm(`${k.ders} ${k.ogretmen} ${k.grup} ${k.salon}`).includes(fl);
    const cip = (ad, A, k, v) => `<button class="cip ${A.includes(v) ? 'secili' : ''}" data-dysec="${k}|${v}">${ad}</button>`;
    kok.innerHTML = bas('DYK Programı', `${egitimYili()} · hafta içi okul dersleri sonrası destekleme ve yetiştirme kursları`, '<button class="ikincil" data-dyx="ogretmen">Öğretmen programları</button><button class="ikincil" data-dyx="ozet">Ek ders özeti</button><button class="ikincil" data-dyx="kaydet">Kaydet</button><button class="birincil" data-dyx="yazdir">Programı yazdır</button>') + dySekme() +
      `<div class="kart id-not">Saat dilimleri <b>Evraklar › Ders Zaman Çizelgesi</b>'ndeki DYK ayarından gelir: ${DY.D.map((d, i) => `<b>${i + 1}. ders ${zcS(d.g)}–${zcS(d.c)}</b>`).join(', ')}. Kurs eklemek için dersi, öğretmeni, grubu ve dersliği yazın; günleri ve saatleri seçip "Ekle"ye basın. Aynı saatte aynı öğretmen ya da derslik iki kez kullanılırsa kırmızıyla gösterilir.</div>
      <div style="display:grid;grid-template-columns:330px 1fr;gap:14px;align-items:start">
      <div class="kart" style="margin:0"><b style="font-size:15px">${DY.sec ? 'Kursu düzenle' : 'Kurs ekle'}</b>
        <div class="id-form" style="grid-template-columns:1fr;margin-top:8px">
          <label>Öğretmen<input list="dyOgr" data-dyf="ogretmen" value="${esc(F.ogretmen)}" placeholder="Adını yazın"></label>
          <label>Ders<input list="dyDers" data-dyf="ders" value="${esc(F.ders)}" placeholder="ör. Matematik"></label>
          <label>Grup / sınıf<input data-dyf="grup" value="${esc(F.grup)}" placeholder="ör. 12. sınıflar TYT, 11-A"></label>
          <label>Derslik<input list="dySalon" data-dyf="salon" value="${esc(F.salon)}" placeholder="ör. 12-A"></label></div>
        <div id="dyGunBilgi" class="soluk kucuk" style="margin-top:6px;line-height:1.5">${esc(dyGunYazi(F.ogretmen.trim()))}</div>
        ${DY.sec ? '' : `<div style="margin-top:10px;border:1px solid rgba(34,232,255,.35);border-radius:10px;padding:10px"><b>Ders programına göre otomatik yerleştir</b><div class="soluk kucuk" style="margin:4px 0 8px">Öğretmenin dersinin olduğu ve çıkışta okulda bulunduğu günlere konur; çakışma olan saat atlanır. Sonra kutuya tıklayıp değiştirebilirsiniz.</div>
          <div class="id-satir" style="gap:8px"><label style="margin:0">Haftalık saat<input type="number" min="1" max="20" data-dyf="saat" value="${esc(F.saat)}" style="width:80px"></label><button class="birincil" data-dyx="oto">Otomatik yerleştir</button></div></div>
          <div class="soluk kucuk" style="margin:10px 0 0">ya da günleri ve saatleri elle seçin:</div>`}
        <datalist id="dyOgr">${O.map(o => `<option value="${esc(o.ad)}">${esc(o.brans || '')}</option>`).join('')}</datalist>
        <datalist id="dyDers">${[...new Set(O.map(o => o.brans && zmBrans(o.brans)).filter(Boolean))].sort((a, b) => a.localeCompare(b, tr)).map(b => `<option value="${esc(b)}">`).join('')}</datalist>
        <datalist id="dySalon">${Object.keys((PRG && PRG.siniflar) || {}).sort(sinifSira).map(s => `<option value="${esc(s)}">`).join('')}</datalist>
        <span class="id-et">Günler</span><div class="cipler">${DY_GUN.map((g, i) => cip(DY_KISA[i], F.gun, 'gun', i)).join('')}</div>
        <span class="id-et">Saatler</span><div class="cipler">${DY.D.map((d, i) => cip(`${i + 1}. ders · ${zcS(d.g)}`, F.dilim, 'dilim', i + 1)).join('')}</div>
        <div class="dugmeler" style="justify-content:flex-start;margin:10px 0 0">${DY.sec ? '<button class="birincil" data-dyx="guncelle">Güncelle</button><button class="ikincil" data-dyx="sil">Sil</button><button class="bag" data-dyx="vazgec">Vazgeç</button>' : '<button class="birincil" data-dyx="ekle">Ekle</button><button class="bag" data-dyx="temizle">Temizle</button>'}</div>
        <div id="idBilgi" class="id-bilgi"></div>
        <span class="id-et">Öğretmenlerin haftalık DYK saati</span><div class="soluk kucuk" style="line-height:1.8">${[...og].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], tr)).map(([a, n]) => `<button class="bag" data-dyfil="${esc(a)}" style="padding:0">${esc(C.baslik(a))}</button> ${n}`).join(' · ') || 'Henüz kurs yok.'}</div></div>
      <div class="kart" style="margin:0"><div class="id-satir" style="gap:8px;margin-bottom:8px"><input data-dyfiltre="1" value="${esc(DY.filtre)}" placeholder="Öğretmen, ders, grup ya da derslik ara" style="max-width:300px"><span class="soluk kucuk">${K.length} ders saati · ${og.size} öğretmen${cak.size ? ` · <b style="color:#fca5a5">${cak.size} çakışma</b>` : ''}</span></div>
        <div style="overflow-x:auto"><table class="liste" style="table-layout:fixed;min-width:760px;width:100%"><colgroup><col style="width:96px">${DY_GUN.map(() => '<col>').join('')}</colgroup><thead><tr><th>Saat</th>${DY_GUN.map(g => `<th>${g}</th>`).join('')}</tr></thead><tbody>
        ${DY.D.map((d, i) => `<tr><td style="vertical-align:top"><b>${i + 1}. ders</b><div class="soluk kucuk">${zcS(d.g)}–${zcS(d.c)}</div></td>${DY_GUN.map((_, g) => `<td style="vertical-align:top">${K.filter(k => +k.gun === g && +k.dilim === i + 1 && goster(k)).map(k => `<button data-dyk="${esc(k.id)}" style="display:block;width:100%;text-align:left;margin:0 0 5px;padding:6px 8px;border-radius:8px;cursor:pointer;font:inherit;color:inherit;background:${cak.has(k.id) ? 'rgba(239,68,68,.18)' : DY.sec === k.id ? 'rgba(34,232,255,.18)' : 'rgba(255,255,255,.05)'};border:1px solid ${cak.has(k.id) ? '#ef4444' : DY.sec === k.id ? '#22e8ff' : 'rgba(255,255,255,.12)'}"><b>${esc(k.ders || '—')}</b><div class="kucuk">${esc(C.baslik(k.ogretmen || ''))}</div><div class="soluk kucuk">${esc([k.grup, k.salon].filter(Boolean).join(' · '))}</div></button>`).join('')}<button class="bag kucuk" data-dyhucre="${g}|${i + 1}">+ ekle</button></td>`).join('')}</tr>`).join('')}
        </tbody></table></div></div></div>`;
  }
  // DYK öğrenci atama çözücüsü (28 Kasım 2026): dersler 24 kişilik gruplara bölünür, gruplara saat verilir, öğrenciler çakışmasız gruplara dağıtılır;
  // saat yerleşimi ve öğrenci dağıtımı dönüşümlü iyileştirilir, en iyi sonuç tutulur.
  function dykAta(D, S, kap, mevcut, tohum, sec) {
    sec = sec || {}; const GA = sec.gunAyri === false ? 0 : 200, trc = (g, s) => { if (!sec.tercih || !g.ogretmen) return 0; const T = sec.tercih(g.ogretmen); return T && T.size && !T.has(SL[s].gun) ? 0.5 : 0; };
    let r = (tohum || 1) >>> 0; const rnd = () => ((r = (Math.imul(r, 1103515245) + 12345) >>> 0) / 4294967296);
    const SL = []; for (const g of S.gun) for (let d = 1; d <= S.dilim; d++) SL.push({ gun: g, dilim: d });
    const NS = SL.length;
    const G = [], dersG = [];
    D.forEach((c, ci) => {
      const n = Math.max(1, +c.grup || Math.ceil(c.ogr.length / kap)); dersG[ci] = [];
      for (let i = 0; i < n; i++) { const g = { id: G.length, ders: c.ad, ci, sira: i + 1, adet: n, ogretmen: (c.ogretmen && c.ogretmen.length) ? c.ogretmen[i % c.ogretmen.length] : '', saat: Math.max(1, Math.min(c.saat || 2, S.gun.length)), sl: [], uye: 0 }; G.push(g); dersG[ci].push(g); }
    });
    // öğrenciler
    const OI = new Map(); D.forEach((c, ci) => c.ogr.forEach(no => { if (!OI.has(no)) OI.set(no, []); if (!OI.get(no).includes(ci)) OI.get(no).push(ci); }));
    const OG = [...OI.entries()].map(([no, L]) => ({ no, L, sec: {} }));      // sec[ci] = grup
    OG.sort((a, b) => b.L.length - a.L.length);
    const ogrtDolu = new Set((mevcut || []).map(m => m.ogretmen + '|' + m.gun + '|' + m.dilim));

    // ders birlikteliği (iki ders kaç ortak öğrenci)
    const ND = D.length, W = Array.from({ length: ND }, () => new Float64Array(ND));
    for (const o of OG) for (const a of o.L) for (const b of o.L) if (a !== b) W[a][b]++;

    // A0: başlangıç slot yerleşimi — oturumları sırayla en ucuz slota koy (ders birlikteliği ağırlığıyla)
    const slotDers = Array.from({ length: NS }, () => new Float64Array(ND));  // slottaki derse ait grup "payı"
    const tSlot = new Map();  // ogretmen|sl -> adet
    const tKey = (t, s) => t + '|' + s;
    const gunSay = (g, gun, haric) => g.sl.filter((s, i) => i !== haric && SL[s].gun === gun).length;
    const slotMal = (g, s, haric) => {
      let c = 0; const pay = 1 / g.adet;
      for (let d = 0; d < ND; d++) if (slotDers[s][d]) c += W[g.ci][d] * slotDers[s][d] * pay;
      c += slotDers[s][g.ci] * 40;                       // kardeş gruplar aynı saatte olmasın (esneklik)
      if (g.ogretmen) { c += ((tSlot.get(tKey(g.ogretmen, s)) || 0)) * 1000; if (ogrtDolu.has(g.ogretmen + '|' + SL[s].gun + '|' + SL[s].dilim)) c += 1000; }
      c += gunSay(g, SL[s].gun, haric) * GA + trc(g, s);  // aynı grup aynı gün iki kez olmasın; öğretmenin okulda olduğu gün
      return c;
    };
    const koy = (g, s) => { g.sl.push(s); slotDers[s][g.ci] += 1 / g.adet; if (g.ogretmen) tSlot.set(tKey(g.ogretmen, s), (tSlot.get(tKey(g.ogretmen, s)) || 0) + 1); };
    const kaldir = (g, i) => { const s = g.sl[i]; g.sl.splice(i, 1); slotDers[s][g.ci] -= 1 / g.adet; if (g.ogretmen) tSlot.set(tKey(g.ogretmen, s), tSlot.get(tKey(g.ogretmen, s)) - 1); return s; };
    const sira = G.slice().sort((a, b) => W[b.ci].reduce((x, y) => x + y, 0) / b.adet - W[a.ci].reduce((x, y) => x + y, 0) / a.adet);
    for (const g of sira) for (let k = 0; k < g.saat; k++) { let en = Infinity, sec = []; for (let s = 0; s < NS; s++) { const m = slotMal(g, s, -1); if (m < en - 1e-9) { en = m; sec = [s]; } else if (m < en + 1e-9) sec.push(s); } koy(g, sec[Math.floor(rnd() * sec.length)]); }

    // B: öğrencileri gruplara dağıt (çakışmasız kombinasyon ara, kapasiteye uy)
    const occ = new Map();  // no -> Int8Array(NS)
    const ata = (o, ci, g) => { const old = o.sec[ci]; const A = occ.get(o.no); if (old) { old.uye--; for (const s of old.sl) A[s]--; } o.sec[ci] = g; if (g) { g.uye++; for (const s of g.sl) A[s]++; } };
    const ogrPaket = (o) => {
      // o'nun tüm derslerini boşalt, en iyi kombinasyonu DFS ile seç
      for (const ci of o.L) ata(o, ci, null);
      const A = occ.get(o.no); let en = Infinity, enSec = null; const cur = []; let say = 0;
      const L = o.L.slice().sort((a, b) => dersG[a].length - dersG[b].length);
      const dfs = (i, c) => {
        if (c >= en || say > 4000) return; if (i === L.length) { en = c; enSec = cur.slice(); return; }
        const ci = L[i]; const gs = dersG[ci].slice().sort(() => rnd() - 0.5);
        for (const g of gs) { say++;
          let cc = 0; for (const s of g.sl) cc += A[s];
          if (g.uye >= kap) cc += 50;
          for (const s of g.sl) A[s]++; cur.push(g); dfs(i + 1, c + cc); cur.pop(); for (const s of g.sl) A[s]--;
        }
      };
      dfs(0, 0);
      L.forEach((ci, i) => ata(o, ci, enSec[i]));
      return en;
    };
    for (const o of OG) occ.set(o.no, new Int8Array(NS));
    // başlangıç: dengeli
    for (const o of OG) ogrPaket(o);
    const ogrCezaHesap = () => { let c = 0; for (const o of OG) { const A = occ.get(o.no); for (let s = 0; s < NS; s++) if (A[s] > 1) c += A[s] - 1; } return c; };
    const tasma = () => G.reduce((x, g) => x + Math.max(0, g.uye - kap), 0);

    // A/B dönüşümlü iyileştirme
    const gOgr = (g) => OG.filter(o => o.sec[g.ci] === g);
    const ekCeza = () => { let c = 0; for (const v of tSlot.values()) if (v > 1) c += (v - 1) * 20; for (const g of G) for (let i = 0; i < g.sl.length; i++) { if (GA && gunSay(g, SL[g.sl[i]].gun, i)) c += 2; if (g.ogretmen && ogrtDolu.has(g.ogretmen + '|' + SL[g.sl[i]].gun + '|' + SL[g.sl[i]].dilim)) c += 20; } return c; };
    const toplam = () => ogrCezaHesap() * 1 + tasma() * 50 + ekCeza();
    let enIyi = null, enC = Infinity;
    const kaydet = () => { enIyi = { sl: G.map(g => g.sl.slice()), sec: OG.map(o => ({ ...o.sec })) }; };
    const geri = () => { for (const o of OG) for (const ci of o.L) ata(o, ci, null); G.forEach((g, i) => { while (g.sl.length) kaldir(g, 0); enIyi.sl[i].forEach(s => koy(g, s)); }); OG.forEach((o, i) => { for (const ci of o.L) ata(o, ci, enIyi.sec[i][ci]); }); };
    for (let tur = 0; tur < 60; tur++) {
      const c = toplam(); if (c < enC) { enC = c; kaydet(); } if (c === 0) break;
      // A: her oturumu, grubun gerçek üyelerine göre en iyi slota taşı
      for (const g of G.slice().sort(() => rnd() - 0.5)) {
        const uyeler = gOgr(g);
        for (let i = 0; i < g.sl.length; i++) {
          // üyeleri bu oturumdan çıkar
          const s0 = g.sl[i]; for (const o of uyeler) occ.get(o.no)[s0]--;
          let en = Infinity, sec = [];
          for (let s = 0; s < NS; s++) {
            let m = 0; if (g.ogretmen) { m += ((tSlot.get(tKey(g.ogretmen, s)) || 0) - (s === s0 ? 1 : 0)) * 1000; if (ogrtDolu.has(g.ogretmen + '|' + SL[s].gun + '|' + SL[s].dilim)) m += 1000; }
            m += gunSay(g, SL[s].gun, i) * GA + trc(g, s); for (const o of uyeler) if (occ.get(o.no)[s] > 0) m++;
            if (m < en - 1e-9) { en = m; sec = [s]; } else if (m < en + 1e-9) sec.push(s);
          }
          const yeni = rnd() < 0.05 ? Math.floor(rnd() * NS) : sec[Math.floor(rnd() * sec.length)];
          kaldir(g, i); g.sl.splice(i, 0, yeni); slotDers[yeni][g.ci] += 1 / g.adet; if (g.ogretmen) tSlot.set(tKey(g.ogretmen, yeni), (tSlot.get(tKey(g.ogretmen, yeni)) || 0) + 1);
          for (const o of uyeler) occ.get(o.no)[yeni]++;
        }
      }
      // B: çakışan öğrencileri yeniden yerleştir
      for (const o of OG.slice().sort(() => rnd() - 0.5)) { const A = occ.get(o.no); let k = false; for (let s = 0; s < NS; s++) if (A[s] > 1) { k = true; break; } if (k || tur % 5 === 0) ogrPaket(o); }
      for (const g of G) if (g.uye > kap) { for (const o of gOgr(g)) { if (g.uye <= kap) break; ogrPaket(o); } }
    }
    if (toplam() > enC) geri();
    // öğretmen çakışması sayısı
    let ogrtCeza = 0; for (const [k, v] of tSlot) if (v > 1) ogrtCeza += v - 1;
    for (const g of G) for (const s of g.sl) if (g.ogretmen && ogrtDolu.has(g.ogretmen + '|' + SL[s].gun + '|' + SL[s].dilim)) ogrtCeza++;
    const cakisan = [];
    for (const o of OG) { const M = new Map(); for (const ci of o.L) { const g = o.sec[ci]; if (!g) continue; for (const s of g.sl) { if (!M.has(s)) M.set(s, []); M.get(s).push(g); } } for (const [s, v] of M) if (v.length > 1) cakisan.push({ no: o.no, gun: SL[s].gun, dilim: SL[s].dilim, gruplar: v.map(g => g.ders + ' ' + g.sira) }); }
    const out = G.map(g => ({ id: g.id, ders: g.ders, sira: g.sira, adet: g.adet, ogretmen: g.ogretmen, ogr: gOgr(g).map(o => o.no), s: g.sl.map(s => SL[s]).sort((a, b) => a.gun - b.gun || a.dilim - b.dilim) }));
    return { G: out, cakisan, ogrCeza: ogrCezaHesap(), ogrtCeza, tasma: tasma(), gunTekrar: G.filter(g => new Set(g.sl.map(s => SL[s].gun)).size < g.sl.length).length };
  }
  // DYK › Öğrenci atama (28 Kasım 2026): başvuru Excel'i (sütun başı ders, altında öğrenciler) → 24 kişilik gruplar, çakışmasız haftalık program.
  // Mevcut programa dokunmaz; "Programa ekle" ile DY.M.K'ya eklenir, grup üyeleri DY.M.G[anahtar] = { ders, harf, ogretmen, ogr: [no] } olarak saklanır.
  const DYA_KAP = 24, dyHarf = i => String.fromCharCode(64 + i);
  DY.A = { dosya: '', D: [], yok: [], Z: null, ara: '', tohum: 1, tercih: true, gunAyri: true, eklendi: false, calisiyor: false };
  function dyaEsle(v) {   // hücre → öğrenci no (okul no, "no ad", ya da ad soyad)
    const t = String(v == null ? '' : v).trim(); if (!t) return null;
    const m = t.match(/^\d{1,6}/); if (m) { const o = OGR.find(x => String(x.no) === String(+m[0])); if (o) return String(o.no); }
    const n = norm(t.replace(/^\d+\s*[-.)]?\s*/, '')); if (!n) return null;
    const L = OGR.filter(o => norm(o.ad) === n); return L.length === 1 ? String(L[0].no) : null;
  }
  function dyaOku(R) {
    const bas_ = R.findIndex(r => (r || []).some(x => String(x == null ? '' : x).trim())); if (bas_ < 0) return { D: [], yok: [] };
    const H = R[bas_].map(x => String(x == null ? '' : x).trim()), D = [], yok = [];
    H.forEach((ad, j) => { if (!ad) return; const ogr = [];
      for (const r of R.slice(bas_ + 1)) { const v = (r || [])[j]; if (v == null || !String(v).trim()) continue; const no = dyaEsle(v); if (no) { if (!ogr.includes(no)) ogr.push(no); } else yok.push({ ham: String(v).trim(), ders: ad }); }
      if (ogr.length || yok.some(y => y.ders === ad)) D.push({ ad, ogr, saat: 2, grup: Math.max(1, Math.ceil(ogr.length / DYA_KAP)), ogretmen: [] }); });
    return { D, yok };
  }
  async function dyDosya(ev) {
    const t = ev.target, d = t.dataset || {};
    if (d.dyadosya && t.files && t.files[0]) { const f = t.files[0];
      try { const R = await dosyaSatirlar(f), x = dyaOku(R); if (!x.D.length) { uyar('Dosyada ders sütunu bulunamadı. İlk satırda ders adları, altında öğrenciler olmalı.'); return; }
        Object.assign(DY.A, { dosya: f.name, D: x.D, yok: x.yok, Z: null, eklendi: false }); dyCiz(); } catch (e) { uyar('Dosya okunamadı: ' + (e.message || e)); }
      t.value = ''; return; }
    if (d.dyaogr !== undefined) { const c = DY.A.D[+d.dyaogr], v = t.value.trim(); if (c && v && !c.ogretmen.includes(v)) { c.ogretmen.push(v); DY.A.Z = null; } dyCiz(); return; }
    if (d.dyafix !== undefined) { const j = DY.A.yok.findIndex(y_ => y_.ham + '|' + y_.ders === d.dyafix), y = DY.A.yok[j], m = t.value.trim().match(/^\d+/), o = m && OGR.find(x => String(x.no) === m[0]); if (!y || !o) return;
      const c = DY.A.D.find(c_ => c_.ad === y.ders); if (c && !c.ogr.includes(String(o.no))) c.ogr.push(String(o.no)); DY.A.yok.splice(j, 1); DY.A.Z = null; dyCiz(); return; }
    if (d.dyasec) { DY.A[d.dyasec] = t.checked; DY.A.Z = null; dyCiz(); return; }
  }
  function dyaCoz() {
    const A = DY.A, mevcut = DY.M.K.filter(k => k.ogretmen).map(k => ({ ogretmen: k.ogretmen, gun: +k.gun, dilim: +k.dilim })), onb = new Map();
    const tercih = A.tercih ? (ad => { if (!onb.has(ad)) onb.set(ad, new Set(dyOgrGunler(ad).filter(x => x.cikista).map(x => x.gun))); return onb.get(ad); }) : null;
    const D = A.D.filter(c => c.ogr.length).map(c => ({ ad: c.ad, saat: Math.max(1, Math.min(5, +c.saat || 2)), grup: Math.max(1, +c.grup || 1), ogretmen: c.ogretmen, ogr: c.ogr.slice() }));
    let en = null, enP = Infinity;   // birkaç deneme, en az çakışmalı olan
    for (let k = 0; k < 3 && enP > 0; k++) { const z = dykAta(D.map(c => ({ ...c, ogr: c.ogr.slice() })), { gun: [0, 1, 2, 3, 4], dilim: DY.D.length }, DYA_KAP, mevcut, A.tohum * 7 + k, { tercih, gunAyri: A.gunAyri });
      const p = z.ogrtCeza * 1000 + z.tasma * 100 + z.ogrCeza * 10 + (A.gunAyri ? z.gunTekrar : 0); if (p < enP) { enP = p; en = z; } }
    return en;
  }
  const dyaOgr = no => OGR.find(o => String(o.no) === String(no)) || { no, ad: '', sinif: '' };
  const dyaZaman = g => g.s.map(s => `${DY_KISA[s.gun]} ${s.dilim}. ders`).join(', ');
  function dyAtaCiz() {
    const A = DY.A, Z = A.Z, O = ogretmenler();
    const ust = bas('DYK Programı', `${egitimYili()} · başvuru listesinden öğrencileri gruplara atama ve çakışmasız program`, '<button class="ikincil" data-dyx="aornek">Örnek Excel indir</button>') + dySekme() +
      `<div class="kart id-not">Başvuru Excel'ini yükleyin: <b>her sütunun başında ders adı, altında o dersi seçen öğrenciler</b> (okul numarası ya da adı soyadı). Her ders ${DYA_KAP} kişilik gruplara bölünür; öğrenciler, <b>hiçbir öğrencinin ve öğretmenin aynı saatte iki dersi olmayacak</b> şekilde gruplara dağıtılır ve haftalık program kurulur. Mevcut programa dokunulmaz; "Programa ekle" deyince eklenir.</div>`;
    const dosyaDug = ad => `<label class="ikincil" style="cursor:pointer;margin-left:auto">${ad}<input type="file" data-dyadosya="1" accept=".xlsx,.xls,.csv,.txt" style="display:none"></label>`;
    if (!A.D.length) { kok.innerHTML = ust + `<div class="kart"><div class="dya-adim"><i>1</i><b>Başvuru listesi</b><span class="soluk kucuk">Excel, CSV</span>${dosyaDug('Excel dosyasını seç')}</div><div id="idBilgi" class="id-bilgi"></div></div>`; return; }
    const top = A.D.reduce((t, c) => t + c.ogr.length, 0), kisi = new Set(A.D.flatMap(c => c.ogr)).size;
    let h = ust + `<div class="kart"><div class="dya-adim"><i>1</i><b>Başvuru listesi</b><span class="soluk kucuk">${esc(A.dosya)} · ${kisi} öğrenci · ${A.D.length} ders · ${top} başvuru</span>${dosyaDug('Başka dosya yükle')}</div>
      ${A.yok.length ? `<div class="soluk kucuk" style="margin-top:8px;line-height:1.9">Eşleşmeyen ${A.yok.length} kayıt (düzeltilmezse yok sayılır):<datalist id="dyaOgrL">${OGR.map(o => `<option value="${esc(o.no + ' · ' + C.baslik(o.ad) + ' · ' + o.sinif)}">`).join('')}</datalist>
        ${A.yok.map((y, i) => `<div><b class="kirmizi">"${esc(y.ham)}"</b> (${esc(y.ders)}) → <input list="dyaOgrL" data-dyafix="${esc(y.ham + '|' + y.ders)}" placeholder="öğrenciyi seçin" style="max-width:260px;padding:3px 8px"></div>`).join('')}</div>` : ''}</div>
      <div class="kart"><div class="dya-adim"><i>2</i><b>Ders ayarları</b><span class="soluk kucuk">grup sayısı ${DYA_KAP} kişiye göre önerildi, değiştirebilirsiniz · öğretmenler gruplara sırayla verilir</span></div>
      <datalist id="dyOgr">${O.map(o => `<option value="${esc(o.ad)}">${esc(o.brans || '')}</option>`).join('')}</datalist>
      <div style="overflow-x:auto"><table class="liste" style="margin-top:10px;min-width:640px"><thead><tr><th>Ders</th><th style="text-align:center">Başvuru</th><th style="text-align:center">Grup</th><th style="text-align:center">Haftalık saat</th><th>Öğretmen(ler)</th></tr></thead><tbody>
      ${A.D.map((c, i) => `<tr><td><b>${esc(c.ad)}</b></td><td style="text-align:center">${c.ogr.length}</td><td style="text-align:center"><input type="number" min="1" max="30" data-dyag="${i}|grup" value="${c.grup}" style="width:60px;text-align:center;padding:4px"></td><td style="text-align:center"><input type="number" min="1" max="5" data-dyag="${i}|saat" value="${c.saat}" style="width:60px;text-align:center;padding:4px"></td>
        <td>${c.ogretmen.map((t, j) => `<button class="cip secili" data-dyaosil="${i}|${j}" style="margin:2px">${esc(C.baslik(t))} ×</button>`).join('')}<input list="dyOgr" data-dyaogr="${i}" placeholder="+ öğretmen" style="max-width:170px;padding:4px 8px"></td></tr>`).join('')}</tbody></table></div>
      <div class="id-satir" style="gap:14px;margin-top:12px;flex-wrap:wrap"><label style="margin:0;display:flex;gap:6px;align-items:center;flex-direction:row"><input type="checkbox" data-dyasec="tercih" ${A.tercih ? 'checked' : ''}> Öğretmenin ders programına bak (çıkışta okulda olduğu günleri tercih et)</label>
        <label style="margin:0;display:flex;gap:6px;align-items:center;flex-direction:row"><input type="checkbox" data-dyasec="gunAyri" ${A.gunAyri ? 'checked' : ''}> Aynı grubun iki dersi aynı güne düşmesin</label>
        <button class="birincil" data-dyx="acoz" style="margin-left:auto">${A.calisiyor ? 'Hesaplanıyor…' : 'Programı oluştur'}</button></div><div id="idBilgi" class="id-bilgi"></div></div>`;
    if (Z) {
      const ogrSay = new Set(Z.G.flatMap(g => g.ogr)).size, cakOgr = new Set(Z.cakisan.map(c => c.no));
      const kut = g => `<div class="dya-kut"><b>${esc(g.ders)} ${dyHarf(g.sira)}</b> <span class="soluk kucuk">${g.ogr.length} öğr.</span><div class="kucuk">${esc(C.baslik(g.ogretmen || '—'))}</div></div>`;
      const an = norm(A.ara), bul = an ? Z.G.flatMap(g => g.ogr).filter((v, i, a) => a.indexOf(v) === i).map(dyaOgr).filter(o => String(o.no) === A.ara.trim() || (an.length > 2 && norm(o.ad).includes(an))).slice(0, 5) : [];
      h += `<div class="kart"><div class="dya-adim"><i>3</i><b>Önerilen program</b><span class="soluk kucuk">hafta içi · ${DY.D.length} ders saati · beğenmezseniz "Yeniden dene"</span></div>
        <div class="dya-ozet"><div><span class="soluk kucuk">Grup</span><b>${Z.G.length}</b></div><div><span class="soluk kucuk">Yerleşen öğrenci</span><b>${ogrSay}</b></div><div><span class="soluk kucuk">Öğrenci çakışması</span><b style="color:${Z.ogrCeza ? '#ff6b6b' : '#3ef08a'}">${Z.ogrCeza}</b></div><div><span class="soluk kucuk">Öğretmen çakışması</span><b style="color:${Z.ogrtCeza ? '#ff6b6b' : '#3ef08a'}">${Z.ogrtCeza}</b></div><div><span class="soluk kucuk">En kalabalık grup</span><b style="${Z.tasma ? 'color:#ff6b6b' : ''}">${Math.max(0, ...Z.G.map(g => g.ogr.length))}</b></div></div>
        ${Z.ogrCeza || Z.ogrtCeza || Z.tasma ? `<div class="kucuk kirmizi" style="margin:0 0 10px;line-height:1.6">${Z.ogrtCeza ? `Öğretmen çakışması: bir öğretmene haftada ${DY.D.length * 5} saatten fazla ya da mevcut DYK saatleriyle çakışan ders düştü; o derse öğretmen ekleyin. ` : ''}${Z.tasma ? `${Z.tasma} öğrenci ${DYA_KAP} kişiyi aşan gruplarda; grup sayısını artırın. ` : ''}${cakOgr.size ? `Çakışan öğrenciler: ${[...cakOgr].slice(0, 15).map(n => { const o = dyaOgr(n); return esc(`${n} ${C.baslik(o.ad)}`); }).join(', ')}${cakOgr.size > 15 ? ` ve ${cakOgr.size - 15} öğrenci daha` : ''}. "Yeniden dene", grup sayısını artırmak ya da haftalık saati azaltmak çözebilir.` : ''}</div>` : ''}
        <div style="overflow-x:auto"><table class="liste" style="table-layout:fixed;min-width:900px;width:100%"><colgroup><col style="width:96px">${DY_GUN.map(() => '<col>').join('')}</colgroup><thead><tr><th>Saat</th>${DY_GUN.map(g => `<th>${g}</th>`).join('')}</tr></thead><tbody>
        ${DY.D.map((d, i) => `<tr><td style="vertical-align:top"><b>${i + 1}. ders</b><div class="soluk kucuk">${zcS(d.g)}–${zcS(d.c)}</div></td>${DY_GUN.map((_, gi) => `<td style="vertical-align:top">${Z.G.filter(g => g.s.some(x => x.gun === gi && x.dilim === i + 1)).sort((a, b) => a.ders.localeCompare(b.ders, tr) || a.sira - b.sira).map(kut).join('')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
        <div class="id-satir" style="gap:8px;margin-top:12px;flex-wrap:wrap;align-items:flex-start"><input data-dyaara="1" value="${esc(A.ara)}" placeholder="Öğrenci ara (no ya da ad)" style="max-width:240px"><div id="dyaAraSonuc" class="kucuk" style="line-height:1.7">${dyaAraYazi(bul)}</div></div>
        <div class="dugmeler dg-2" style="justify-content:flex-start;margin-top:14px;flex-wrap:wrap"><button class="birincil" data-dyx="aekle">${A.eklendi ? 'Programa eklendi ✓' : 'Programa ekle'}</button><button class="ikincil" data-dyx="ayeni">Yeniden dene</button><button class="ikincil" data-dyx="agrup">Grup listelerini yazdır</button><button class="ikincil" data-dyx="aogr">Öğrenci programlarını yazdır</button><button class="ikincil" data-dyx="aexcel">Excel olarak indir</button></div>
        <div class="soluk kucuk" style="margin-top:8px">Aynı saatte ${Math.max(0, ...DY.D.flatMap((_, i) => DY_GUN.map((__, gi) => Z.G.filter(g => g.s.some(x => x.gun === gi && x.dilim === i + 1)).length)))} gruba kadar ders var; derslikleri programa ekledikten sonra "Haftalık program" sekmesinden yazabilirsiniz.</div></div>`;
    }
    kok.innerHTML = h;
  }
  function dyaAraYazi(L) {
    const Z = DY.A.Z; if (!Z || !L.length) return DY.A.ara.trim() ? '<span class="soluk">Öğrenci bulunamadı.</span>' : '';
    return L.map(o => `<div>${esc(o.no)} · ${esc(C.baslik(o.ad))} · ${esc(o.sinif)} → ${Z.G.filter(g => g.ogr.includes(String(o.no))).map(g => `<b>${esc(g.ders)} ${dyHarf(g.sira)}</b> (${esc(dyaZaman(g))})`).join(' · ')}</div>`).join('');
  }
  function dyaGrupBelge() {
    const Z = DY.A.Z, G = Z.G.slice().sort((a, b) => a.ders.localeCompare(b.ders, tr) || a.sira - b.sira);
    return dyBelgeKabuk('DYK grup listeleri', G.map(g => { const L = g.ogr.map(dyaOgr).sort((a, b) => sinifSira(a.sinif, b.sinif) || (+a.no) - (+b.no));
      return `<section class="sy">${dyUst()}<h1>DESTEKLEME VE YETİŞTİRME KURSU GRUP LİSTESİ</h1><div style="font-size:10.5pt;margin-bottom:3mm;line-height:1.6"><b>Ders:</b> ${esc(g.ders)} · <b>Grup:</b> ${dyHarf(g.sira)} · <b>Öğretmen:</b> ${esc(C.baslik(g.ogretmen || ''))}<br><b>Gün ve saat:</b> ${esc(g.s.map(s => `${DY_GUN[s.gun]} ${s.dilim}. ders (${dySaat(s.dilim)})`).join(', '))} · <b>Öğrenci sayısı:</b> ${L.length}</div>
        <table><thead><tr><th style="width:9mm">#</th><th style="width:18mm">No</th><th>Adı soyadı</th><th style="width:18mm">Sınıf</th>${[1, 2, 3, 4, 5].map(() => '<th style="width:15mm"></th>').join('')}</tr></thead><tbody>${L.map((o, i) => `<tr><td style="text-align:center">${i + 1}</td><td style="text-align:center">${esc(o.no)}</td><td>${esc(C.baslik(o.ad))}</td><td style="text-align:center">${esc(o.sinif)}</td>${[1, 2, 3, 4, 5].map(() => '<td></td>').join('')}</tr>`).join('')}</tbody></table>
        <div class="imz"><div>${esc(C.baslik(g.ogretmen || ''))}<br>Kurs öğretmeni</div><div>${esc(MUDUR)}<br>Okul Müdürü</div></div></section>`; }).join(''), false);
  }
  function dyaOgrBelge() {
    const Z = DY.A.Z, L = [...new Set(Z.G.flatMap(g => g.ogr))].map(dyaOgr).sort((a, b) => sinifSira(a.sinif, b.sinif) || (+a.no) - (+b.no));
    return dyBelgeKabuk('DYK öğrenci programları', `<style>.op{border:.3mm solid #8fa3bf;border-radius:2mm;padding:3mm 4mm;margin-bottom:4mm;break-inside:avoid}.op h2{font-size:11pt;margin:0 0 2mm}.op td,.op th{font-size:9pt;padding:1.2mm 2mm}</style><section class="sy">
      ${L.map(o => `<div class="op"><h2>${esc(C.baslik(o.ad))} · ${esc(o.sinif)} · No ${esc(o.no)}</h2><table><thead><tr><th>Ders</th><th>Grup</th><th>Öğretmen</th><th>Gün ve saat</th></tr></thead><tbody>${Z.G.filter(g => g.ogr.includes(String(o.no))).sort((a, b) => (a.s[0] || {}).gun - (b.s[0] || {}).gun).map(g => `<tr><td>${esc(g.ders)}</td><td style="text-align:center">${dyHarf(g.sira)}</td><td>${esc(C.baslik(g.ogretmen || ''))}</td><td>${esc(g.s.map(s => `${DY_GUN[s.gun]} ${dySaat(s.dilim)}`).join(', '))}</td></tr>`).join('')}</tbody></table></div>`).join('')}</section>`, false);
  }
  async function dyaTik(x, d) {
    const A = DY.A;
    if (d.dyaosil) { const [i, j] = d.dyaosil.split('|').map(Number); A.D[i].ogretmen.splice(j, 1); A.Z = null; dyCiz(); return true; }
    if (x === 'aornek') { indir('DYK başvuru örneği', [['Matematik', 'Fizik', 'Kimya'], ['1001', '1001', '1003'], ['1002', '1004', ''], ['Ayşe Yılmaz', '', '']]); return true; }
    if (x === 'acoz' || x === 'ayeni') {
      if (!A.D.some(c => c.ogr.length)) { bilgi('Önce başvuru listesini yükleyin.', 'kirmizi'); return true; }
      if (x === 'ayeni') A.tohum++;
      A.calisiyor = true; dyCiz(); await new Promise(r => setTimeout(r, 40));
      try { A.Z = dyaCoz(); A.eklendi = false; } catch (e) { A.calisiyor = false; dyCiz(); bilgi('Program kurulamadı: ' + (e.message || e), 'kirmizi'); return true; }
      A.calisiyor = false; dyCiz(); const p = kok.querySelector('.dya-ozet'); if (p) p.scrollIntoView({ behavior: 'smooth', block: 'center' }); return true; }
    const Z = A.Z; if (!Z) return false;
    if (x === 'aekle') {
      if (A.eklendi) { uyar('Bu program zaten eklendi. Yeniden eklemek için "Yeniden dene" ya da "Programı oluştur" deyin.'); return true; }
      const n = Z.G.reduce((t, g) => t + g.s.length, 0);
      if (!await onayla(`${Z.G.length} grup, haftada ${n} ders saati DYK programına eklensin mi? Mevcut kurslar silinmez, değişmez.` + (Z.ogrCeza || Z.ogrtCeza ? '\n\nDikkat: programda hâlâ çakışma var.' : ''))) return true;
      DY.M.G = DY.M.G || {};
      for (const g of Z.G) { const ak = 'g' + Math.random().toString(36).slice(2, 9); DY.M.G[ak] = { ders: g.ders, harf: dyHarf(g.sira), ogretmen: g.ogretmen, ogr: g.ogr.slice(), t: new Date().toISOString().slice(0, 10) };
        for (const s of g.s) DY.M.K.push({ id: Math.random().toString(36).slice(2, 10), gun: s.gun, dilim: s.dilim, ders: g.ders, ogretmen: g.ogretmen, grup: `${dyHarf(g.sira)} grubu (${g.ogr.length} öğr.)`, salon: '', ag: ak }); }
      DY.degisti = true; try { await dyKaydet(); A.eklendi = true; dyCiz(); bilgi(`${n} ders saati programa eklendi ve kaydedildi. "Haftalık program" sekmesinden derslikleri yazabilirsiniz.`, 'yesil'); } catch (e) { dyCiz(); bilgi('Kaydedilemedi: ' + C.hataYaz(e), 'kirmizi'); }
      return true; }
    if (x === 'agrup') { C.belgeOnizle(dyaGrupBelge(), 'DYK grup listeleri', false); return true; }
    if (x === 'aogr') { C.belgeOnizle(dyaOgrBelge(), 'DYK öğrenci programları', false); return true; }
    if (x === 'aexcel') { const R = [['No', 'Adı soyadı', 'Sınıf', 'Ders', 'Grup', 'Öğretmen', 'Gün ve saat']];
      for (const g of Z.G.slice().sort((a, b) => a.ders.localeCompare(b.ders, tr) || a.sira - b.sira)) for (const no of g.ogr) { const o = dyaOgr(no); R.push([o.no, C.baslik(o.ad), o.sinif, g.ders, dyHarf(g.sira), C.baslik(g.ogretmen || ''), g.s.map(s => `${DY_GUN[s.gun]} ${dySaat(s.dilim)}`).join(', ')]); }
      indir('DYK öğrenci atama', R); return true; }
    return false;
  }
  function dyBelgeKabuk(baslik, govde, yatay) {
    return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>${esc(baslik)}</title><style>
@page{size:A4 ${yatay ? 'landscape' : 'portrait'};margin:12mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}body{font-family:Arial,"Liberation Sans",sans-serif;font-size:9.5pt;color:#0f2147;margin:0;padding:12mm}@media print{body{padding:0}}
.sy{page-break-after:always}.sy:last-child{page-break-after:auto}.ust{position:relative;text-align:center;min-height:17mm;padding-top:1mm}.ust img{position:absolute;left:0;top:0;height:17mm}.ust b{display:block;font-size:13pt}.ust span{font-size:10pt;color:#444}
h1{text-align:center;font-size:14pt;margin:3mm 0 4mm;letter-spacing:.4px}table{border-collapse:collapse;width:100%}th{background:#0f2147;color:#fff;padding:2mm;border:.3mm solid #0f2147;font-size:10pt}td{border:.3mm solid #8fa3bf;padding:1.6mm 2mm;vertical-align:top}td.s{width:24mm;text-align:center;background:#f1f4f9}
.k{border-left:1mm solid #d4a64a;background:#fbf7ec;padding:1mm 1.6mm;margin-bottom:1.2mm;break-inside:avoid}.k b{display:block;font-size:9.5pt}.k i{font-style:normal;color:#444;font-size:8.5pt}tr{break-inside:avoid}thead{display:table-header-group}
.imz{display:flex;justify-content:space-between;margin-top:9mm;text-align:center;break-inside:avoid}.imz div{width:65mm}.top{margin-top:3mm;font-size:10pt}
</style></head><body>${govde}</body></html>`;
  }
  const dyUst = () => `<div class="ust"><img src="${LOGO()}" alt=""><b>ÜMRANİYE MERKEZ ANADOLU LİSESİ</b><span>${esc(egitimYili())} EĞİTİM ÖĞRETİM YILI</span></div>`;
  function dyIzgara(K, ogrGoster) {
    return `<table style="table-layout:fixed"><colgroup><col style="width:24mm">${DY_GUN.map(() => '<col>').join('')}</colgroup><thead><tr><th>Saat</th>${DY_GUN.map(g => `<th>${g}</th>`).join('')}</tr></thead><tbody>${DY.D.map((d, i) => `<tr><td class="s"><b>${i + 1}. ders</b><br>${zcS(d.g)} – ${zcS(d.c)}</td>${DY_GUN.map((_, g) => `<td>${K.filter(k => +k.gun === g && +k.dilim === i + 1).sort((a, b) => String(a.ders).localeCompare(String(b.ders), tr)).map(k => `<div class="k"><b>${esc(k.ders || '')}</b>${ogrGoster ? `<i>${esc(C.baslik(k.ogretmen || ''))}</i><br>` : ''}<i>${esc([k.grup, k.salon].filter(Boolean).join(' · '))}</i></div>`).join('')}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }
  const dyGenel = () => dyBelgeKabuk('DYK haftalık programı', `<section class="sy">${dyUst()}<h1>DESTEKLEME VE YETİŞTİRME KURSU HAFTALIK PROGRAMI</h1>${dyIzgara(DY.M.K, true)}<div class="imz"><div></div><div>${esc(MUDUR)}<br>Okul Müdürü</div></div></section>`, true);
  function dyOgretmenler() {
    const A = [...new Set(DY.M.K.map(k => k.ogretmen).filter(Boolean))].sort((a, b) => a.localeCompare(b, tr)), O = new Map(ogretmenler().map(o => [o.ad, o.brans]));
    return dyBelgeKabuk('DYK öğretmen programları', A.map(a => { const K = DY.M.K.filter(k => k.ogretmen === a);
      return `<section class="sy">${dyUst()}<h1>DYK ÖĞRETMEN PROGRAMI</h1><div style="margin-bottom:3mm;font-size:11pt"><b>${esc(C.baslik(a))}</b>${O.get(a) ? ' · ' + esc(O.get(a)) : ''}</div>${dyIzgara(K, false)}
        <div class="top">Haftalık DYK ders saati: <b>${K.length}</b></div><div class="imz"><div>Tebliğ aldım<br><br>${esc(C.baslik(a))}<br>İmza</div><div>${esc(MUDUR)}<br>Okul Müdürü</div></div></section>`; }).join('') || '<section class="sy"><h1>Henüz kurs yok</h1></section>', true);
  }
  function dyOzet() {
    const A = [...new Set(DY.M.K.map(k => k.ogretmen).filter(Boolean))].sort((a, b) => a.localeCompare(b, tr)), O = new Map(ogretmenler().map(o => [o.ad, o.brans]));
    const sat = A.map((a, i) => { const K = DY.M.K.filter(k => k.ogretmen === a), gn = DY_GUN.map((g, j) => [g, K.filter(k => +k.gun === j).length]).filter(x => x[1]);
      return `<tr><td style="text-align:center">${i + 1}</td><td>${esc(C.baslik(a))}</td><td>${esc(O.get(a) || '')}</td><td>${esc([...new Set(K.map(k => k.ders))].join(', '))}</td><td>${esc(gn.map(([g, n]) => `${g} ${n}`).join(', '))}</td><td style="text-align:center"><b>${K.length}</b></td></tr>`; }).join('');
    return dyBelgeKabuk('DYK ek ders özeti', `<section class="sy">${dyUst()}<h1>DYK HAFTALIK EK DERS ÖZETİ</h1><table><thead><tr><th style="width:10mm">#</th><th>Adı soyadı</th><th>Branşı</th><th>DYK dersi</th><th>Günlere göre saat</th><th style="width:22mm">Haftalık saat</th></tr></thead><tbody>${sat}
      <tr><td colspan="5" style="text-align:right"><b>Toplam</b></td><td style="text-align:center"><b>${DY.M.K.filter(k => k.ogretmen).length}</b></td></tr></tbody></table><div class="imz"><div>Düzenleyen<br><br>Adı soyadı, imza</div><div>${esc(MUDUR)}<br>Okul Müdürü</div></div></section>`, false);
  }
  async function dyKaydet() { await yaz(`dyk:${egitimYili()}`, DY.M); DY.degisti = false; }
  async function dyTik(ev) {
    const b = ev.target.closest('button'); if (!b) return false; const d = b.dataset, F = DY.f;
    if (d.dysec) { const [k, v] = d.dysec.split('|'), x = +v, A = F[k]; const j = A.indexOf(x); if (j >= 0) A.splice(j, 1); else A.push(x); dyCiz(); return true; }
    if (d.dyhucre) { const [g, s] = d.dyhucre.split('|'); DY.sec = ''; F.gun = [+g]; F.dilim = [+s]; dyCiz(); const i = kok.querySelector('[data-dyf="ogretmen"]'); if (i) i.focus(); return true; }
    if (d.dyk) { const k = DY.M.K.find(x => x.id === d.dyk); if (!k) return true; DY.sec = k.id; Object.assign(F, { ders: k.ders || '', ogretmen: k.ogretmen || '', grup: k.grup || '', salon: k.salon || '', gun: [+k.gun], dilim: [+k.dilim] }); dyCiz(); return true; }
    if (d.dysek) { DY.sek = d.dysek; dyCiz(); return true; }
    if (d.dytatil) { const E = DY.M.E = DY.M.E || {}; E.t = E.t || {}; const t = d.dytatil, simdi = dyTatil(t), resmi = DY_RESMI.includes(t.slice(5)); if (simdi) { if (resmi) E.t[t] = 0; else delete E.t[t]; } else { if (resmi) delete E.t[t]; else E.t[t] = 1; } DY.degisti = true; dyEkKaydet(); dyCiz(); return true; }
    if (d.dyx === 'ekyazdir') { C.belgeOnizle(dyEkBelge(), 'DYK ek ders çizelgesi', true); return true; }
    if (d.dyx === 'ekexcel') { const H = dyEkHesap(DY.ay); indir(`DYK ek ders ${DY.ay}`, [['Adı soyadı', 'Branşı', ...H.G.map(g => g.t.split('-').reverse().join('.')), 'Plan', 'Yapılan'], ...H.O.map(o => [C.baslik(o.ad), zmBrans((ogretmenler().find(x => x.ad === o.ad) || {}).brans || ''), ...H.G.map(g => g.t in o.plan ? (dyTatil(g.t) ? 'T' : o.yap[g.t]) : ''), o.P, o.Y])]); return true; }
    if (d.dyfil !== undefined) { DY.filtre = d.dyfil; dyCiz(); return true; }
    if (DY.sek === 'atama' && (d.dyaosil || /^a(ornek|coz|yeni|ekle|grup|ogr|excel)$/.test(d.dyx || ''))) return dyaTik(d.dyx, d);
    const x = d.dyx; if (!x) return false;
    if (x === 'ekle' || x === 'guncelle') {
      if (!F.ders.trim() && !F.ogretmen.trim()) { bilgi('Ders ya da öğretmen yazın.', 'kirmizi'); return true; }
      if (!F.gun.length || !F.dilim.length) { bilgi('En az bir gün ve bir saat seçin.', 'kirmizi'); return true; }
      if (x === 'guncelle') DY.M.K = DY.M.K.filter(k => k.id !== DY.sec);
      for (const g of F.gun) for (const s of F.dilim) DY.M.K.push({ id: Math.random().toString(36).slice(2, 10), gun: g, dilim: s, ders: F.ders.trim(), ogretmen: F.ogretmen.trim(), grup: F.grup.trim(), salon: F.salon.trim() });
      const n = F.gun.length * F.dilim.length; DY.sec = ''; F.gun = []; F.dilim = []; DY.degisti = true;
      try { await dyKaydet(); dyCiz(); bilgi(`${n} ders saati ${x === 'ekle' ? 'eklendi' : 'güncellendi'} ve kaydedildi.` + (dyCakisma().size ? ' Çakışma var, kırmızı kutulara bakın.' : ''), dyCakisma().size ? 'kirmizi' : 'yesil'); } catch (e) { dyCiz(); bilgi('Kaydedilemedi: ' + C.hataYaz(e), 'kirmizi'); }
      return true; }
    if (x === 'oto') {
      const ad = F.ogretmen.trim(), n = Math.max(1, Math.min(20, +F.saat || 2)); if (!ad) { bilgi('Önce öğretmeni yazın.', 'kirmizi'); return true; }
      const L = dyOgrGunler(ad); if (!L.length) { bilgi('Bu öğretmen ders programında bulunamadı; günleri elle seçin.', 'kirmizi'); return true; }
      const dolu = (g, s) => DY.M.K.some(k => +k.gun === g && +k.dilim === s && ((ad && dersAn(k.ogretmen || '') === dersAn(ad)) || (F.salon.trim() && dersAn(k.salon || '') === dersAn(F.salon.trim()))));
      const Y = []; for (const x_ of L.filter(x_ => x_.cikista).concat(L.filter(x_ => !x_.cikista))) { for (let s_ = 1; s_ <= DY.D.length && Y.length < n; s_++) if (!dolu(x_.gun, s_)) Y.push([x_.gun, s_]); if (Y.length >= n) break; }
      if (!Y.length) { bilgi('Uygun boş saat bulunamadı.', 'kirmizi'); return true; }
      const ders = F.ders.trim() || zmBrans((ogretmenler().find(o => o.ad === ad) || {}).brans || '');
      for (const [g, s_] of Y) DY.M.K.push({ id: Math.random().toString(36).slice(2, 10), gun: g, dilim: s_, ders, ogretmen: ad, grup: F.grup.trim(), salon: F.salon.trim(), oto: 1 });
      const cik = Y.filter(([g]) => (L.find(x_ => x_.gun === g) || {}).cikista).length;
      DY.degisti = true; try { await dyKaydet(); } catch (e) {}
      Object.assign(F, { gun: [], dilim: [] }); dyCiz();
      bilgi(`${Y.length} saat yerleştirildi: ${[...new Set(Y.map(([g]) => DY_GUN[g]))].join(', ')}.` + (cik < Y.length ? ` ${Y.length - cik} saat, öğretmenin çıkışta okulda olmadığı güne kondu.` : '') + (Y.length < n ? ` ${n - Y.length} saat için uygun yer bulunamadı.` : ''), cik < Y.length || Y.length < n ? 'kirmizi' : 'yesil');
      return true; }
    if (x === 'sil') { if (!await onayla('Bu ders saati programdan silinsin mi?')) return true; DY.M.K = DY.M.K.filter(k => k.id !== DY.sec); DY.sec = ''; Object.assign(F, { gun: [], dilim: [] }); DY.degisti = true; try { await dyKaydet(); } catch (e) {} dyCiz(); bilgi('Silindi.', 'yesil'); return true; }
    if (x === 'vazgec' || x === 'temizle') { DY.sec = ''; Object.assign(F, { ders: '', ogretmen: '', grup: '', salon: '', gun: [], dilim: [] }); dyCiz(); return true; }
    if (x === 'kaydet') { try { await dyKaydet(); bilgi('Kaydedildi.', 'yesil'); } catch (e) { bilgi('Kaydedilemedi: ' + C.hataYaz(e), 'kirmizi'); } return true; }
    if (x === 'yazdir') { C.belgeOnizle(dyGenel(), 'DYK haftalık programı', true); return true; }
    if (x === 'ogretmen') { C.belgeOnizle(dyOgretmenler(), 'DYK öğretmen programları', true); return true; }
    if (x === 'ozet') { C.belgeOnizle(dyOzet(), 'DYK ek ders özeti', false); return true; }
    return false;
  }
  function dyGirdi(ev) { const t = ev.target, d = t.dataset;
    if (d.dyay) { if (/^\d{4}-\d{2}$/.test(t.value)) { DY.ay = t.value; dyCiz(); } return; }
    if (d.dyag) { const [i, k] = d.dyag.split('|'), c = DY.A.D[+i]; if (c) { c[k] = Math.max(1, +t.value || 1); DY.A.Z = null; } return; }
    if (d.dyaara) { DY.A.ara = t.value; const b_ = kok.querySelector('#dyaAraSonuc'), an = norm(t.value); if (b_ && DY.A.Z) b_.innerHTML = dyaAraYazi(an ? [...new Set(DY.A.Z.G.flatMap(g => g.ogr))].map(dyaOgr).filter(o => String(o.no) === t.value.trim() || (an.length > 2 && norm(o.ad).includes(an))).slice(0, 5) : []); return; }
    if (d.dyek) { const [tarih, ad] = d.dyek.split('|'), E = DY.M.E = DY.M.E || {}; E.g = E.g || {}; const plan = DY.M.K.filter(k => k.ogretmen === ad && +k.gun === (new Date(tarih + 'T12:00:00').getDay() + 6) % 7).length, v = Math.max(0, Math.min(12, +t.value || 0));
      E.g[tarih] = E.g[tarih] || {}; if (t.value !== '' && v !== plan) E.g[tarih][ad] = v; else delete E.g[tarih][ad]; if (!Object.keys(E.g[tarih]).length) delete E.g[tarih];
      const td = t.closest('td'); if (td) td.style.background = v === 0 ? 'rgba(239,68,68,.15)' : v !== plan ? 'rgba(255,212,59,.13)' : ''; DY.degisti = true; dyEkKaydet(); return; }
    if (d.dyfiltre) { DY.filtre = t.value; const p = t.selectionStart; dyCiz(); const y = kok.querySelector('[data-dyfiltre]'); if (y) { y.focus(); y.setSelectionRange(p, p); } return; }
    if (d.dyf) { DY.f[d.dyf] = t.value; if (d.dyf === 'ogretmen') { const b_ = kok.querySelector('#dyGunBilgi'); if (b_) b_.textContent = dyGunYazi(t.value.trim()); }
      if (d.dyf === 'ders') DY.f.dersOto = false;
      if (d.dyf === 'ogretmen' && (!DY.f.ders || DY.f.dersOto)) { const o = ogretmenler().find(o => o.ad === t.value); if (o && o.brans) { DY.f.ders = zmBrans(o.brans); DY.f.dersOto = true; const i = kok.querySelector('[data-dyf="ders"]'); if (i) i.value = DY.f.ders; } } } }

  // ================================================================ 9) DEVAMSIZLIK (26 Kasım 2026)
  // Kaynak: e-Okul devamsızlık Excel'i (özürlü / özürsüz / toplam gün). Kurallar: Ortaöğretim Kurumları Yönetmeliği md. 36 (lise):
  //  · özürsüz 10 günü ya da toplam sınırı (genel 30; özel durumlarda 40 / 60 / 70) geçen öğrenci devamsızlıktan başarısız sayılır
  //  · velisine devamsızlığın 5., 15., 25. günlerinde (özel durumlarda ayrıca 40. ve 55.) yazılı bildirim yapılır, tebligat kayda geçirilir
  // Veri: umal_idari 'devam:<yıl>' → { tarih, dosya, R:{no:{ol, oz, top, ad, sinif}}, ozel:{no:tür}, teb:{no:{gün: tarih}} }
  const DV_OZEL = { '': ['Genel', 10, 30, false], yakin: ['Birinci derece yakın kaybı', 10, 40, true], tedavi: ['Sürekli / yatarak tedavi, organ nakli', 10, 60, true], koruma: ['Koruma-bakım altında ya da tutuklu', 10, 60, true], kaynastirma: ['Tam zamanlı kaynaştırma / özel eğitim', 20, 70, true] };
  const DV = { M: null, degisti: false, filtre: 'uyari', sinif: '', ara: '', zam: 0 };
  // öğrencinin durum bilgisi (idarenin girdiği): M.not[no] = { durum, aciklama, tarih, kim }
  const DV_DURUM = ['Veli arandı', 'Veli okula çağrıldı', 'Veli ile görüşüldü', 'Öğrenci ile görüşüldü', 'Rehberlik servisine yönlendirildi', 'Sağlık raporu bekleniyor', 'Sağlık raporu teslim edildi', 'Sağlık sorunu var', 'Ailevi / sosyal durum', 'Nakil işlemi', 'Takipte', 'Diğer'];
  function dvNotKaydet() { clearTimeout(DV.zam); DV.zam = setTimeout(async () => { try { await yaz(`devam:${egitimYili()}`, DV.M); DV.degisti = false; bilgi('Durum bilgisi kaydedildi.', 'yesil'); } catch (e) { bilgi('Kaydedilemedi: ' + C.hataYaz(e), 'kirmizi'); } }, 1200); }
  const dvSinir = no => DV_OZEL[(DV.M.ozel || {})[no] || ''] || DV_OZEL[''];
  const dvGunler = no => dvSinir(no)[3] ? [5, 15, 25, 40, 55] : [5, 15, 25];
  const dvS = x => String(Math.round(x * 10) / 10).replace('.', ',');
  function dvDurum(no) {   // öğrencinin devamsızlık durumu ve uyarıları
    const d = DV.M.R[no], [, oS, tS] = dvSinir(no), U = [];
    const bas = d.oz > oS || d.top > tS, yakin = !bas && (d.oz >= oS - 2 || d.top >= tS - 5);
    if (bas) U.push(['kir', d.oz > oS ? `Özürsüz ${oS} günü geçti` : `Toplam ${tS} günü geçti`]);
    else if (yakin) U.push(['tur', 'Sınıra yakın · ' + [d.oz >= oS - 2 ? `özürsüz ${dvS(oS - d.oz)}` : '', d.top >= tS - 5 ? `toplam ${dvS(tS - d.top)}` : ''].filter(Boolean).join(', ') + ' gün hakkı kaldı']);
    const teb = (DV.M.teb || {})[no] || {}, bek = dvGunler(no).filter(g => d.top >= g && !teb[g]);
    if (bek.length) U.push(['sar', `Veliye bildirim yapılmadı · ${bek.map(g => g + '. gün').join(', ')}`]);
    return { d, bas, yakin, bek, U, risk: (bas ? 1000 : yakin ? 500 : 0) + (bek.length ? 200 : 0) + d.oz * 3 + d.top };
  }
  async function devam() {
    kok.innerHTML = '<div class="soluk">Yükleniyor…</div>';
    try { DV.M = (await oku(`devam:${egitimYili()}`)) || { tarih: '', dosya: '', R: {}, ozel: {}, teb: {} }; } catch (e) { kok.innerHTML = bas('Devamsızlık') + `<div class="kart">${kurulumHata(e)}</div>`; return; }
    DV.M.R = DV.M.R || {}; DV.M.ozel = DV.M.ozel || {}; DV.M.teb = DV.M.teb || {}; DV.M.not = DV.M.not || {}; DV.degisti = false; dvCiz();
  }
  function dvCiz() {
    const M = DV.M, nl = Object.keys(M.R), ob = new Map(OGR.map(o => [String(o.no), o]));
    const L = nl.map(no => { const o = ob.get(no) || {}, d = M.R[no]; return { no, ad: o.ad || d.ad || '', sinif: o.sinif || d.sinif || '', ...dvDurum(no) }; });
    const say = { bas: L.filter(x => x.bas).length, yakin: L.filter(x => x.yakin).length, bek: L.filter(x => x.bek.length).length };
    const SL = [...new Set(L.map(x => x.sinif).filter(Boolean))].sort(sinifSira), a = norm(DV.ara);
    const G = L.filter(x => (DV.filtre === 'hepsi' || (DV.filtre === 'uyari' ? x.U.length && (x.bas || x.yakin || x.bek.length) : DV.filtre === 'bas' ? x.bas : DV.filtre === 'yakin' ? x.yakin : x.bek.length))
      && (!DV.sinif || (DV.sinif.length <= 2 ? seviye(x.sinif) === DV.sinif : x.sinif === DV.sinif)) && (!a || norm(x.ad + ' ' + x.no).includes(a))).sort((p, q) => q.risk - p.risk || sinifSira(p.sinif, q.sinif));
    const eski = M.tarih && (new Date(bugun()) - new Date(M.tarih)) / 864e5 > 7;
    const kutu = (k, n, ad, renk) => `<button data-dvf="${k}" class="kart" style="margin:0;text-align:left;cursor:pointer;${DV.filtre === k ? `border-color:${renk};background:${renk}14` : ''}"><b style="display:block;font-size:26px;color:${renk}">${n}</b><span class="soluk kucuk">${ad}</span></button>`;
    const etR = { kir: 'background:rgba(239,68,68,.16);color:#fca5a5', tur: 'background:rgba(251,146,60,.16);color:#fdba74', sar: 'background:rgba(255,212,59,.14);color:#ffe066', gri: 'background:rgba(148,163,184,.14);color:#cbd5e1' };
    kok.innerHTML = bas('Devamsızlık', `${egitimYili()} · e-Okul devamsızlık listesi · Ortaöğretim Kurumları Yönetmeliği md. 36`, nl.length ? '<button class="ikincil" data-dvx="liste">Uyarı listesini yazdır</button><button class="ikincil" data-dvx="durumliste">Durum listesini yazdır</button><button class="birincil" data-dvx="kaydet">Kaydet</button>' : '') +
      `<div class="kart"><div class="id-satir" style="flex-wrap:wrap;gap:10px"><label class="ikincil" style="cursor:pointer">e-Okul devamsızlık Excel'ini yükle<input type="file" data-dvdosya="1" accept=".xls,.xlsx,.csv,.html,.htm,.xml" multiple style="display:none"></label>
        <span class="soluk">${nl.length ? `${nl.length} öğrenci · ${esc(tGos(M.tarih))} tarihli liste${M.dosya ? ' · ' + esc(M.dosya) : ''}` : 'Henüz liste yüklenmedi'}</span></div>
        ${eski ? `<div style="margin-top:8px;color:#ffe066">Liste ${Math.floor((new Date(bugun()) - new Date(M.tarih)) / 864e5)} gün önce yüklendi; uyarıların doğru olması için e-Okul'dan güncel listeyi alıp yükleyin.</div>` : ''}
        <div class="soluk kucuk" style="margin-top:8px">e-Okul › Devamsızlık işlemleri › devamsızlık listesini (Excel) indirip buraya yükleyin. Okul No ile Özürlü / Özürsüz sütunları kendiliğinden bulunur; yeni liste eskisinin üstüne yazılır, özel durumlar ve veli bildirim kayıtları korunur.</div><div id="idBilgi" class="id-bilgi"></div></div>
      ${nl.length ? `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:12px 0">${kutu('uyari', say.bas + say.yakin + L.filter(x => !x.bas && !x.yakin && x.bek.length).length, 'Uyarı alan öğrenci', '#22e8ff')}${kutu('bas', say.bas, 'Devamsızlıktan başarısız (sınır geçildi)', '#ef4444')}${kutu('yakin', say.yakin, 'Sınıra yakın', '#fb923c')}${kutu('bek', say.bek, 'Veliye bildirim bekliyor', '#ffd43b')}</div>
      <div class="kart"><div class="id-satir" style="flex-wrap:wrap;gap:8px"><input data-dvara="1" placeholder="Ad ya da numara" value="${esc(DV.ara)}" style="max-width:220px">
        <div class="cipler"><button class="cip ${!DV.sinif ? 'secili' : ''}" data-dvs="">Tümü</button>${SV.map(v => `<button class="cip ${DV.sinif === v ? 'secili' : ''}" data-dvs="${v}">${v}. sınıflar</button>`).join('')}</div>
        <select data-dvsinif="1" style="max-width:130px"><option value="">Şube</option>${SL.map(s => `<option ${DV.sinif === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select><button class="bag" data-dvf="hepsi">Bütün öğrenciler</button><span class="soluk kucuk">${G.length} öğrenci</span></div>
        <div style="overflow-x:auto;margin-top:10px"><table class="liste"><thead><tr><th>Şube</th><th>No</th><th>Öğrenci</th><th>Özürlü</th><th>Özürsüz</th><th>Toplam</th><th>Sınır</th><th>Uyarılar</th><th>Durum bilgisi</th><th>Veli bildirimi</th><th></th></tr></thead><tbody>
        ${G.slice(0, 400).map(x => { const [ozAd, oS, tS] = dvSinir(x.no), teb = (M.teb || {})[x.no] || {};
          return `<tr><td>${esc(x.sinif)}</td><td>${esc(x.no)}</td><td><b>${esc(C.baslik(x.ad))}</b></td><td class="c">${dvS(x.d.ol)}</td><td class="c" style="${x.d.oz > oS ? 'color:#fca5a5;font-weight:800' : ''}">${dvS(x.d.oz)}</td><td class="c" style="${x.d.top > tS ? 'color:#fca5a5;font-weight:800' : ''}"><b>${dvS(x.d.top)}</b></td>
            <td><select data-dvozel="${esc(x.no)}" title="Özel durum (md. 36)" style="max-width:150px">${Object.entries(DV_OZEL).map(([k, v]) => `<option value="${k}" ${((M.ozel || {})[x.no] || '') === k ? 'selected' : ''}>${v[1]} / ${v[2]} · ${v[0]}</option>`).join('')}</select></td>
            <td>${x.U.map(([r, t]) => `<span style="display:inline-block;margin:1px 3px 1px 0;padding:2px 8px;border-radius:99px;font-size:11.5px;font-weight:700;${etR[r]}">${esc(t)}</span>`).join('') || '<span class="soluk">—</span>'}</td>
            <td style="min-width:220px">${(() => { const n = (M.not || {})[x.no] || {}; return `<select data-dvdurum="${esc(x.no)}" style="width:100%"><option value="">Durum seçin</option>${[...new Set([...DV_DURUM, ...(n.durum && !DV_DURUM.includes(n.durum) ? [n.durum] : [])])].map(t => `<option ${n.durum === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select><input data-dvacik="${esc(x.no)}" value="${esc(n.aciklama || '')}" placeholder="Açıklama, görüşme notu" style="width:100%;margin-top:4px">${n.tarih ? `<div class="soluk kucuk">${esc(tGos(n.tarih))}${n.kim ? ' · ' + esc(n.kim) : ''}</div>` : ''}`; })()}</td>
            <td>${dvGunler(x.no).filter(g => x.d.top >= g).map(g => `<button class="cip ${teb[g] ? 'secili' : ''}" data-dvteb="${esc(x.no)}|${g}" title="${teb[g] ? tGos(teb[g]) + ' tarihinde bildirildi' : 'Bildirim yapıldı olarak işaretle'}">${g}. gün${teb[g] ? ' ✓' : ''}</button>`).join(' ') || '<span class="soluk">—</span>'}</td>
            <td><button class="ikincil" data-dvyazi="${esc(x.no)}">Veli yazısı</button></td></tr>`; }).join('') || '<tr><td colspan="11" class="soluk">Bu filtrede öğrenci yok.</td></tr>'}</tbody></table></div>
        ${G.length > 400 ? '<div class="soluk kucuk">İlk 400 öğrenci gösteriliyor; şube ya da arama ile daraltın.</div>' : ''}</div>
      <div class="kart soluk kucuk" style="line-height:1.6"><b>Uygulanan kurallar (Ortaöğretim Kurumları Yönetmeliği md. 36)</b><br>
        Özürsüz devamsızlığı 10 günü ya da toplam devamsızlığı 30 günü geçen öğrenci, puanı ne olursa olsun devamsızlıktan başarısız sayılır. Birinci derece yakın kaybında toplam sınır 40, sürekli / yatarak tedavi ve organ naklinde, koruma-bakım altındaki ve tutuklu öğrencilerde 60, tam zamanlı kaynaştırma / özel eğitimde 70 gündür (özürsüz 20); öğrencinin özel durumu "Sınır" sütunundan seçilir.<br>
        Devamsızlığın 5., 15. ve 25. günlerinde (özel durumlarda ayrıca 40. ve 55. günlerinde) veliye yazılı bildirim yapılır; bildirim yapılınca o günün düğmesine basılarak kayda geçirilir. "Sınıra yakın": özürsüz hakkı 2 günden, toplam hakkı 5 günden az kalan öğrenci. Art arda 2 gün özürsüz gelmeyen öğrencinin velisine ayrıca haber verilir; geç kalmalar ve günlük durum e-Okul'dan izlenir.</div>` : ''}`;
  }
  function dvVeliYazi(nolar) {
    const ob = new Map(OGR.map(o => [String(o.no), o]));
    const tek = no => { const d = DV.M.R[no], o = ob.get(no) || {}, [, oS, tS] = dvSinir(no), ad = C.baslik(o.ad || d.ad || ''), sn = o.sinif || d.sinif || '';
      return `<section class="sy"><div class="ust" style="position:relative"><img class="lg" src="${LOGO()}" alt="">T.C.<br>ÜMRANİYE KAYMAKAMLIĞI<br>ÜMRANİYE MERKEZ ANADOLU LİSESİ MÜDÜRLÜĞÜ</div>
        <div class="ss"><span>Sayı : ……………………</span><span>${tGos(bugun())}</span></div><div>Konu : Öğrenci devamsızlığı</div>
        <p class="hit">Sayın ${esc(ad)} Velisi,</p>
        <p>Okulumuz ${esc(sn)} sınıfı, ${esc(no)} numaralı öğrencisi <b>${esc(ad)}</b>, ${esc(tGos(DV.M.tarih || bugun()))} tarihi itibarıyla aşağıdaki süre kadar devamsızlık yapmıştır:</p>
        <table><tr><th>Özürlü</th><th>Özürsüz</th><th>Toplam</th></tr><tr><td>${dvS(d.ol)} gün</td><td>${dvS(d.oz)} gün</td><td><b>${dvS(d.top)} gün</b></td></tr></table>
        <p>Ortaöğretim Kurumları Yönetmeliği'nin 36. maddesi gereğince özürsüz devamsızlığı ${oS} günü ya da toplam devamsızlığı ${tS} günü geçen öğrenci, ders puanları ne olursa olsun devamsızlıktan başarısız sayılır ve sınıf tekrar eder.</p>
        <p>Öğrencinizin okula düzenli devamının sağlanması ve varsa özür belgelerinin okul idaresine teslim edilmesi için okulumuza gelmenizi rica ederim.</p>
        <div class="imz">${esc(MUDUR)}<br>Okul Müdürü</div>
        <div class="kes">TEBELLÜĞ</div><p>Öğrencim ${esc(ad)} (${esc(sn)} · ${esc(no)}) hakkındaki devamsızlık durumuna ilişkin bildirimi ……/……/20…… tarihinde tebellüğ ettim.</p>
        <div class="tb"><div>Tebliğ eden<br><br>Adı soyadı, imza</div><div>Tebellüğ eden (veli)<br><br>Adı soyadı, imza</div></div></section>`; };
    return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Devamsızlık bildirimi</title><style>
@page{size:A4 portrait;margin:16mm 18mm}*{box-sizing:border-box}body{font-family:"Times New Roman",Times,serif;font-size:12pt;color:#000;margin:0;padding:16mm 18mm}@media print{body{padding:0}}
.sy{page-break-after:always}.sy:last-child{page-break-after:auto}.ust{text-align:center;font-weight:bold;line-height:1.4;margin-bottom:6mm}.lg{position:absolute;left:0;top:50%;transform:translateY(-50%);height:21mm}.ss{display:flex;justify-content:space-between}
p{line-height:1.6;text-align:justify;margin:3mm 0}.hit{margin-top:8mm}table{border-collapse:collapse;margin:3mm auto;width:110mm}td,th{border:1px solid #000;padding:2mm;text-align:center}
.imz{text-align:center;margin:10mm 0 0 auto;width:70mm}.kes{margin-top:14mm;border-top:1px dashed #000;padding-top:3mm;text-align:center;font-weight:bold;letter-spacing:2px}.tb{display:flex;justify-content:space-between;margin-top:6mm;text-align:center}.tb div{width:70mm}
</style></head><body>${nolar.map(tek).join('')}</body></html>`;
  }
  function dvListeBelge() {
    const ob = new Map(OGR.map(o => [String(o.no), o]));
    const L = Object.keys(DV.M.R).map(no => { const o = ob.get(no) || {}, d = DV.M.R[no]; return { no, ad: o.ad || d.ad || '', sinif: o.sinif || d.sinif || '', ...dvDurum(no) }; })
      .filter(x => x.bas || x.yakin || x.bek.length).filter(x => !DV.sinif || (DV.sinif.length <= 2 ? seviye(x.sinif) === DV.sinif : x.sinif === DV.sinif)).sort((p, q) => sinifSira(p.sinif, q.sinif) || q.risk - p.risk);
    return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Devamsızlık uyarı listesi</title><style>
@page{size:A4 landscape;margin:12mm}*{box-sizing:border-box}body{font-family:Arial,sans-serif;font-size:10pt;margin:0;padding:12mm}@media print{body{padding:0}}h1{font-size:14pt;text-align:center;margin:0 0 1mm;padding-top:2mm}.alt{text-align:center;color:#444;margin-bottom:4mm}.lg{position:absolute;left:0;top:50%;transform:translateY(-50%);height:14mm}
*{-webkit-print-color-adjust:exact;print-color-adjust:exact}table{border-collapse:collapse;width:100%}th{background:#13305a;color:#fff;padding:1.6mm;border:.3mm solid #0b2142}td{border:.3mm solid #8fa3bf;padding:1.3mm 2mm}td.c{text-align:center}tr.b td{background:#fee2e2}tr{break-inside:avoid}thead{display:table-header-group}
</style></head><body><div style="position:relative;min-height:15mm"><img class="lg" src="${LOGO()}" alt=""><h1>ÜMRANİYE MERKEZ ANADOLU LİSESİ · DEVAMSIZLIK UYARI LİSTESİ</h1><div class="alt">${egitimYili()} · e-Okul listesi: ${tGos(DV.M.tarih)} · ${DV.sinif ? (DV.sinif.length <= 2 ? DV.sinif + '. sınıflar' : DV.sinif) : 'bütün sınıflar'} · ${L.length} öğrenci</div></div>
<table><thead><tr><th>#</th><th>Şube</th><th>No</th><th>Adı soyadı</th><th>Özürlü</th><th>Özürsüz</th><th>Toplam</th><th>Sınır (özürsüz / toplam)</th><th>Durum</th></tr></thead><tbody>
${L.map((x, i) => { const [, oS, tS] = dvSinir(x.no); return `<tr class="${x.bas ? 'b' : ''}"><td class="c">${i + 1}</td><td class="c">${esc(x.sinif)}</td><td class="c">${esc(x.no)}</td><td>${esc(C.baslik(x.ad))}</td><td class="c">${dvS(x.d.ol)}</td><td class="c">${dvS(x.d.oz)}</td><td class="c"><b>${dvS(x.d.top)}</b></td><td class="c">${oS} / ${tS}</td><td>${esc(x.U.map(u => u[1]).join(' · '))}</td></tr>`; }).join('')}</tbody></table></body></html>`;
  }
  function dvDurumBelge() {   // uyarı alan ya da durum bilgisi girilen öğrenciler, durum ve açıklamayla
    const ob = new Map(OGR.map(o => [String(o.no), o]));
    const L = Object.keys(DV.M.R).map(no => { const o = ob.get(no) || {}, d = DV.M.R[no]; return { no, ad: o.ad || d.ad || '', sinif: o.sinif || d.sinif || '', n: (DV.M.not || {})[no] || {}, ...dvDurum(no) }; })
      .filter(x => x.bas || x.yakin || x.bek.length || x.n.durum || x.n.aciklama).filter(x => !DV.sinif || (DV.sinif.length <= 2 ? seviye(x.sinif) === DV.sinif : x.sinif === DV.sinif)).sort((p, q) => sinifSira(p.sinif, q.sinif) || q.risk - p.risk);
    return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Devamsızlık durum listesi</title><style>
@page{size:A4 landscape;margin:12mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}body{font-family:Arial,sans-serif;font-size:9.5pt;margin:0;padding:12mm}@media print{body{padding:0}}h1{font-size:14pt;text-align:center;margin:0 0 1mm;padding-top:2mm}.alt{text-align:center;color:#444;margin-bottom:4mm}.lg{position:absolute;left:0;top:50%;transform:translateY(-50%);height:14mm}
table{border-collapse:collapse;width:100%}th{background:#13305a;color:#fff;padding:1.6mm;border:.3mm solid #0b2142}td{border:.3mm solid #8fa3bf;padding:1.3mm 2mm;vertical-align:top}td.c{text-align:center}tr.b td{background:#fee2e2}tr{break-inside:avoid}thead{display:table-header-group}
.imz{display:flex;justify-content:space-between;margin-top:10mm;text-align:center}.imz div{width:70mm}
</style></head><body><div style="position:relative;min-height:15mm"><img class="lg" src="${LOGO()}" alt=""><h1>ÜMRANİYE MERKEZ ANADOLU LİSESİ · DEVAMSIZLIK DURUM LİSTESİ</h1><div class="alt">${egitimYili()} · e-Okul listesi: ${tGos(DV.M.tarih)} · ${DV.sinif ? (DV.sinif.length <= 2 ? DV.sinif + '. sınıflar' : DV.sinif) : 'bütün sınıflar'} · ${L.length} öğrenci · ${tGos(bugun())}</div></div>
<table><thead><tr><th>#</th><th>Şube</th><th>No</th><th>Adı soyadı</th><th>Özürlü</th><th>Özürsüz</th><th>Toplam</th><th>Uyarı</th><th>Veli bildirimi</th><th>Durum</th><th>Açıklama</th></tr></thead><tbody>
${L.map((x, i) => { const teb = (DV.M.teb || {})[x.no] || {}, tb = Object.keys(teb).sort((a, b) => a - b).map(g => `${g}. gün (${tGos(teb[g])})`).join(', ');
  return `<tr class="${x.bas ? 'b' : ''}"><td class="c">${i + 1}</td><td class="c">${esc(x.sinif)}</td><td class="c">${esc(x.no)}</td><td>${esc(C.baslik(x.ad))}</td><td class="c">${dvS(x.d.ol)}</td><td class="c">${dvS(x.d.oz)}</td><td class="c"><b>${dvS(x.d.top)}</b></td>
    <td>${esc(x.bas ? 'Devamsızlıktan başarısız' : x.yakin ? 'Sınıra yakın' : '—')}</td><td>${esc(tb || (x.bek.length ? 'Yapılmadı' : '—'))}</td><td>${esc(x.n.durum || '')}</td><td>${esc(x.n.aciklama || '')}</td></tr>`; }).join('')}</tbody></table>
<div class="imz"><div>Düzenleyen<br><br>Adı soyadı, imza</div><div>${esc(MUDUR)}<br>Okul Müdürü</div></div></body></html>`;
  }
  async function dvDosya(ev) {
    const t = ev.target; if (!t.dataset || !t.dataset.dvdosya || !t.files.length) return; const R = {}; let hata = '', ad = [];
    for (const f of t.files) { try { const sat = /\.xlsx$/i.test(f.name) ? await C.xlsxSatirlar(f) : /\.(xls|html?|xml)$/i.test(f.name) ? await C.xlsSatirlar(f) : (await f.text()).split(/\r?\n/).map(x => x.split(x.includes('\t') ? '\t' : x.includes(';') ? ';' : ',').map(z => z.replace(/^"|"$/g, '')));
        const r = vtDevamOku(sat), k = vtSutun(sat); if (!r.n) { hata = `${f.name}: ${r.hata}`; continue; }
        const bs = k ? sat[k.i].map(x => String(x || '').toLocaleLowerCase(tr).trim()) : [], ks = bs.findIndex(x => /^(sınıf|sinif|şube|sube|sınıfı|şubesi)/.test(x)), ka = bs.findIndex(x => /ad/.test(x) && !/no/.test(x));
        if (k) for (const s of sat.slice(k.i + 1)) { const no = String(s[k.no] || '').replace(/\D/g, ''); if (!r.R[no]) continue; if (ka >= 0) r.R[no].ad = String(s[ka] || '').trim(); if (ks >= 0) r.R[no].sinif = String(s[ks] || '').trim().replace(/\s*\/\s*/, '-').replace(/\s+/g, '').replace(/\.Sınıf/i, ''); }
        Object.assign(R, r.R); ad.push(f.name); } catch (e) { hata = `${f.name}: okunamadı (${e.message || e})`; } }
    t.value = ''; if (hata) uyar(hata); if (!ad.length) return;
    DV.M.R = R; DV.M.tarih = bugun(); DV.M.dosya = ad.join(', ');
    try { await yaz(`devam:${egitimYili()}`, DV.M); DV.degisti = false; } catch (e) { DV.degisti = true; }
    DV.filtre = 'uyari'; dvCiz(); const n = Object.keys(R).length, es = Object.keys(R).filter(no => OGR.some(o => String(o.no) === no)).length;
    bilgi(`${n} öğrencinin devamsızlığı yüklendi ve kaydedildi (${es} öğrenci okul listesiyle eşleşti).`, 'yesil');
  }
  async function dvTik(ev) {
    const b = ev.target.closest('button'); if (!b) return false; const d = b.dataset, M = DV.M;
    if (d.dvf) { DV.filtre = d.dvf; dvCiz(); return true; }
    if (d.dvs !== undefined) { DV.sinif = d.dvs; dvCiz(); return true; }
    if (d.dvteb) { const [no, g] = d.dvteb.split('|'); M.teb[no] = M.teb[no] || {};
      if (M.teb[no][g]) { if (!await onayla(`${g}. gün bildirimi kaydı silinsin mi?`)) return true; delete M.teb[no][g]; } else M.teb[no][g] = bugun();
      try { await yaz(`devam:${egitimYili()}`, M); } catch (e) { DV.degisti = true; } dvCiz(); return true; }
    if (d.dvyazi) { C.belgeOnizle(dvVeliYazi([d.dvyazi]), 'Devamsızlık bildirimi', false); return true; }
    if (d.dvx === 'durumliste') { C.belgeOnizle(dvDurumBelge(), 'Devamsızlık durum listesi', true); return true; }
    if (d.dvx === 'liste') { C.belgeOnizle(dvListeBelge(), 'Devamsızlık uyarı listesi', true); return true; }
    if (d.dvx === 'kaydet') { try { await yaz(`devam:${egitimYili()}`, M); DV.degisti = false; bilgi('Kaydedildi.', 'yesil'); } catch (e) { bilgi('Kaydedilemedi: ' + C.hataYaz(e), 'kirmizi'); } return true; }
    return false;
  }
  function dvGirdi(ev) { const t = ev.target, d = t.dataset;
    if (d.dvara) { DV.ara = t.value; const p = t.selectionStart; dvCiz(); const y = kok.querySelector('[data-dvara]'); if (y) { y.focus(); y.setSelectionRange(p, p); } return; }
    if (d.dvsinif !== undefined) { DV.sinif = t.value; dvCiz(); return; }
    if (d.dvdurum || d.dvacik !== undefined) { const no = d.dvdurum || d.dvacik, n = DV.M.not[no] = DV.M.not[no] || {}; if (d.dvdurum) n.durum = t.value; else n.aciklama = t.value;
      n.tarih = bugun(); n.kim = C.eposta || ''; if (!n.durum && !String(n.aciklama || '').trim()) delete DV.M.not[no]; DV.degisti = true; dvNotKaydet(); return; }
    if (d.dvozel) { if (t.value) DV.M.ozel[d.dvozel] = t.value; else delete DV.M.ozel[d.dvozel]; DV.degisti = true; dvCiz(); } }

  // ================================================================ 7) EVRAKLAR · Sınıf Rehberlik Listesi (26 Kasım 2026)
  // Sınıflar ve sınıf rehber öğretmenleri ders programından (Rehberlik dersini veren öğretmen) gelir, elle değiştirilebilir.
  // Okul rehber öğretmenleri programda yoktur: elle, seviyeye toplu ya da dosyadan (Excel, Word, PDF, CSV) girilir.
  const EV = { M: null, degisti: false, sek: 'rehber', izSinif: '', izNo: '', fa: { ogretmen: '', brans: '', gorev: '', etkinlik: '', tarih: '', saat: '', sinif: '', ogr: [] }, gk: { sev: '10', tarih: '' } };
  const evSiniflar = () => [...new Set(Object.keys((PRG && PRG.siniflar) || {}).concat(siniflar()))].filter(s => /^\d+-/.test(s)).sort(sinifSira);
  function evProgRehber(s) { const L = new Set(); for (const h of Object.values(((PRG && PRG.siniflar) || {})[s] || {})) if (/rehberlik/i.test(h.ders || '')) (h.ogretmen || []).forEach(o => L.add(o)); return [...L].join(', '); }
  const evSR = s => (EV.M.so || {})[s] != null ? EV.M.so[s] : evProgRehber(s);
  const evOR = s => (EV.M.okul || {})[s] || '';
  async function evrak() {
    kok.innerHTML = '<div class="soluk">Yükleniyor…</div>';
    try { EV.M = (await oku('evrak:rehber')) || {}; } catch (e) { kok.innerHTML = bas('Evraklar') + `<div class="kart">${kurulumHata(e)}</div>`; return; }
    EV.M.so = EV.M.so || {}; EV.M.okul = EV.M.okul || {}; EV.M.yil = EV.M.yil || egitimYili(); EV.degisti = false;
    if (window.UMAL_IDARI_EVSEK) { EV.sek = window.UMAL_IDARI_EVSEK; window.UMAL_IDARI_EVSEK = ''; }   // 16 Aralık 2026: menü aramasından doğrudan sekme
    evCiz();
  }
  function evCiz() {
    if (EV.sek === 'izin') return izCiz();
    if (EV.sek === 'faaliyet') return faCiz();
    if (EV.sek === 'gec') return gkCiz();
    if (EV.sek === 'donem') return dsCiz();
    if (EV.sek === 'kayit') return kyCiz();
    if (EV.sek === 'zaman') return zcCiz();
    if (EV.sek === 'meclis') return mcCiz();
    if (EV.sek === 'egzersiz') return egCiz();
    const S = evSiniflar(), bosOR = S.filter(s => !evOR(s)).length, adlar = ogretmenler().map(o => o.ad);
    kok.innerHTML = bas('Evraklar', 'Sınıf Rehberlik Listesi · ' + esc(EV.M.yil), '<button class="ikincil" data-evx="dosya">Dosyadan doldur</button><button class="ikincil" data-evx="excel">Excel</button><button class="ikincil" data-evx="yazdir">Yazdır</button><button class="birincil" data-evx="kaydet">Kaydet</button>') +
      evSekmeler() + `
      <div class="kart id-not">Sınıf rehber öğretmeni ders programındaki <b>Rehberlik</b> dersinden gelir; değiştirilebilir. <b>Okul rehber öğretmeni</b> ders programında olmadığı için burada girilir: aşağıdan seviyeye toplu, tek tek ya da <b>Dosyadan doldur</b> ile okulun listesinden (Excel, Word, PDF). ${bosOR ? `<b style="color:#ff9a3a">${bosOR} sınıfta okul rehber öğretmeni boş.</b>` : '<b style="color:#3ef08a">Bütün sınıflar dolu.</b>'}</div>
      <div class="kart"><span class="id-et" style="margin-top:0">Seviyeye toplu okul rehber öğretmeni</span><div class="id-form">${SV.map(v => `<label>${v}. sınıflar<div class="id-satir"><input data-evsv="${v}" list="evAdlar" placeholder="Ad Soyad"><button class="ikincil" data-evuyg="${v}">Uygula</button></div></label>`).join('')}</div></div>
      <div class="kart"><div class="id-kaydir"><table class="id-liste" style="width:100%"><thead><tr><th style="width:80px">Sınıf</th><th>Sınıf rehber öğretmeni</th><th>Okul rehber öğretmeni</th></tr></thead><tbody>
      ${S.map(s => `<tr><td><b style="border-left:3px solid ${SVR[seviye(s)] || '#22e8ff'};padding-left:7px">${esc(s)}</b></td>
        <td><input data-evso="${esc(s)}" list="evAdlar" value="${esc(evSR(s))}" style="width:100%"></td>
        <td><input data-evor="${esc(s)}" list="evAdlar" value="${esc(evOR(s))}" placeholder="Seçilmedi" style="width:100%"></td></tr>`).join('')}
      </tbody></table></div><datalist id="evAdlar">${adlar.map(a => `<option value="${esc(a)}">`).join('')}</datalist><div id="idBilgi" class="id-bilgi"></div></div>
      <input type="file" id="evDosya" data-evdosya="1" accept=".xlsx,.xls,.docx,.doc,.pdf,.csv,.txt" style="display:none">`;
  }

  // ---- Evraklar sekmeleri
  const evSekmeler = () => `<div class="id-adimlar">${[['rehber', 'Sınıf Rehberlik Listesi'], ['izin', 'İzin Belgesi'], ['faaliyet', 'Faaliyetli Öğrenci Belgesi'], ['gec', 'Geç Kalan Öğrenci Çizelgesi'], ['donem', 'Dönem Sonu İş ve İşlemleri'], ['kayit', 'Öğrenci Kayıt Dosyası'], ['zaman', 'Ders Zaman Çizelgesi'], ['meclis', 'Okul Meclisi'], ['egzersiz', 'Egzersiz Çalışmaları']].map(([k, ad]) => `<button data-evsek="${k}" ${EV.sek === k ? 'class="secili" style="border-color:#ffd43b;color:#ffe580"' : ''}>${ikon('evrak', 18)}${ad}</button>`).join('')}</div>`;
  // ---- Okul Meclisi (29 Kasım 2026): başkan, 7 üye, Onur Kurulu 2. başkanı · sınıf, numara, ad, soyad, telefon
  // Kayıt: umal_idari 'evrak:meclis:<yıl>' = { L: [{ g, sinif, no, ad, soyad, tel }] } · sınıf ve numara yazılınca ad/soyad okul listesinden gelir
  const MC_GOREV = ['Okul Meclisi Başkanı', ...Array.from({ length: 7 }, (_, i) => `Okul Meclisi Üyesi`), 'Onur Kurulu 2. Başkanı'];
  const MC = { V: null, yil: '' };
  async function mcYukle() { MC.yil = egitimYili(); const v = await oku('evrak:meclis:' + MC.yil); MC.V = v && Array.isArray(v.L) ? v : { L: [] }; while (MC.V.L.length < MC_GOREV.length) MC.V.L.push({}); MC.V.L.forEach((r, i) => { r.g = MC_GOREV[i]; }); }
  async function mcCiz() {
    if (!MC.V || MC.yil !== egitimYili()) { kok.innerHTML = '<div class="soluk">Yükleniyor…</div>'; try { await mcYukle(); } catch (e) { kok.innerHTML = bas('Evraklar') + evSekmeler() + `<div class="kart">${kurulumHata(e)}</div>`; return; } }
    const S = evSiniflar();
    kok.innerHTML = bas('Evraklar', 'Okul Meclisi · ' + esc(MC.yil), '<button class="ikincil" data-mcx="excel">Excel</button><button class="ikincil" data-mcx="yazdir">Yazdır</button><button class="birincil" data-mcx="kaydet">Kaydet</button>') + evSekmeler() +
      `<div class="kart id-not">Okul Meclisi başkanı, 7 üyesi ve Onur Kurulu 2. başkanı. <b>Sınıf ve numara</b> yazılınca ad ve soyad okul listesinden gelir; değiştirilebilir.</div>
      <div class="kart"><div class="id-kaydir"><table class="id-liste" style="width:100%;min-width:760px"><thead><tr><th style="width:34px">#</th><th style="width:190px">Görev</th><th style="width:96px">Sınıf</th><th style="width:84px">Numara</th><th>Adı</th><th>Soyadı</th><th style="width:150px">Telefon</th></tr></thead><tbody>
      ${MC.V.L.map((r, i) => `<tr><td style="text-align:center">${i + 1}</td><td><b style="${i === 0 || i === 8 ? 'color:#ffd43b' : ''}">${esc(r.g)}</b></td>
        <td><input data-mc="${i}|sinif" list="mcSinif" value="${esc(r.sinif || '')}" placeholder="Sınıf" style="width:100%"></td>
        <td><input data-mc="${i}|no" inputmode="numeric" value="${esc(r.no || '')}" style="width:100%"></td>
        <td><input data-mc="${i}|ad" value="${esc(r.ad || '')}" style="width:100%"></td>
        <td><input data-mc="${i}|soyad" value="${esc(r.soyad || '')}" style="width:100%"></td>
        <td><input data-mc="${i}|tel" type="tel" inputmode="tel" value="${esc(r.tel || '')}" placeholder="05xx xxx xx xx" style="width:100%"></td></tr>`).join('')}
      </tbody></table></div><datalist id="mcSinif">${S.map(x => `<option value="${esc(x)}">`).join('')}</datalist><div id="idBilgi" class="id-bilgi"></div></div>`;
  }
  function mcGirdi(ev) {
    const t = ev.target, [i, k] = t.dataset.mc.split('|'), r = MC.V.L[+i]; if (!r) return; r[k] = t.value.trim(); EV.degisti = true;
    if (k === 'sinif' || k === 'no') { const o = OGR.find(x => norm(x.sinif) === norm(r.sinif || '') && String(x.no) === String(+r.no)); if (o) {
      const p = C.baslik(o.ad).split(/\s+/); r.soyad = p.length > 1 ? p.pop().toLocaleUpperCase('tr') : ''; r.ad = p.join(' ');
      const tr_ = t.closest('tr'); tr_.querySelector(`[data-mc="${i}|ad"]`).value = r.ad; tr_.querySelector(`[data-mc="${i}|soyad"]`).value = r.soyad; } }
  }
  function mcBelge() {
    return dyBelgeKabuk('Okul Meclisi', `<section class="sy">${dyUst()}<h1>OKUL MECLİSİ VE ONUR KURULU ÖĞRENCİ TEMSİLCİLERİ</h1>
      <table><thead><tr><th style="width:8mm">#</th><th style="width:45mm">Görev</th><th style="width:16mm">Sınıf</th><th style="width:16mm">No</th><th>Adı</th><th>Soyadı</th><th style="width:32mm">Telefon</th></tr></thead><tbody>
      ${MC.V.L.map((r, i) => `<tr><td style="text-align:center">${i + 1}</td><td><b>${esc(r.g)}</b></td><td style="text-align:center">${esc(r.sinif || '')}</td><td style="text-align:center">${esc(r.no || '')}</td><td>${esc(r.ad || '')}</td><td>${esc(r.soyad || '')}</td><td>${esc(r.tel || '')}</td></tr>`).join('')}</tbody></table>
      <div class="imz"><div></div><div>${esc(MUDUR)}<br>Okul Müdürü</div></div></section>`, false);
  }
  async function mcTik(x) {
    if (x === 'kaydet') { try { await yaz('evrak:meclis:' + MC.yil, MC.V); EV.degisti = false; bilgi('Kaydedildi.', 'yesil'); } catch (e) { bilgi('Kaydedilemedi: ' + C.hataYaz(e), 'kirmizi'); } return; }
    if (x === 'yazdir') { C.belgeOnizle(mcBelge(), 'Okul Meclisi', false); return; }
    if (x === 'excel') { indir('Okul Meclisi ' + MC.yil, [['Görev', 'Sınıf', 'Numara', 'Adı', 'Soyadı', 'Telefon'], ...MC.V.L.map(r => [r.g, r.sinif || '', r.no || '', r.ad || '', r.soyad || '', r.tel || ''])]); return; }
  }
  // ---- Egzersiz Çalışmaları (29 Kasım 2026): ders dışı egzersizler · açan öğretmen, açılış/onay, öğrenciler, plan dosyasından aylık/haftalık plan, bu haftanın takvimi
  // Kayıt: umal_idari 'evrak:egzersiz:<yıl>' = { L: [{ id, ad, alan, dal, ogretmen, acilis, onayTarih, onaySayi, yer, seans (metin), durum, ogr: [no], plan: [{ tarih, ay, hafta, saat, konu }], dosya }] }
  // Dayanak: MEB 19.08.2010 tarih ve 2010/49 sayılı genelge (en az öğrenci sayıları, haftada en çok 6 saat ek ders)
  const EG_ALAN = ['Beden eğitimi ve spor', 'Halk oyunları', 'Güzel sanatlar', 'İzcilik', 'Bilim olimpiyatları', 'Proje çalışması'];
  const EG_MIN = { 'futbol': 18, 'hentbol': 14, 'basketbol': 12, 'voleybol': 12, 'atletizm': 12, 'güreş': 10, 'badminton': 8, 'kros': 8, 'judo': 7, 'karate': 7, 'tekvando': 7, 'masa tenisi': 6, 'jimnastik': 6, 'yüzme': 6, 'satranç': 6, 'boks': 6, 'eskrim': 6, 'kayak': 6, 'halk oyunları': 12, 'izcilik': 12, 'resim': 8, 'heykel': 8, 'mimari': 8, 'plastik sanatlar': 8 };
  const EG_DURUM = [['onay', 'Onay bekliyor', '#ffd43b'], ['acik', 'Açık', '#3ef08a'], ['kapandi', 'Kapandı', '#9fb2cc']];
  const EG_GUN = ['pazartesi', 'salı', 'çarşamba', 'perşembe', 'cuma', 'cumartesi', 'pazar'], EG_GK = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
  const EG_AY = ['ocak', 'şubat', 'mart', 'nisan', 'mayıs', 'haziran', 'temmuz', 'ağustos', 'eylül', 'ekim', 'kasım', 'aralık'];
  const EG_RENK = ['#22e8ff', '#c99bff', '#ffb547', '#5ee08a', '#ff8a8a', '#7fb2ff', '#ffe14d', '#66f0c8'];
  const EG = { V: null, yil: '', sec: '', gor: 'ay', hafta: 0, degisti: false };
  const egMin = x => { const k = norm(x.dal || '') || norm(x.alan || ''); for (const [a, n] of Object.entries(EG_MIN)) if (k && (k.includes(norm(a)) || norm(a).includes(k))) return n; return x.alan === 'Halk oyunları' || x.alan === 'İzcilik' ? 12 : null; };
  function egSeans(s) {   // "Salı 15.30-17.10 (2), Perşembe 15.30-17.10" → [{gun, bas, bit, saat}]
    const out = []; for (const p of String(s || '').split(/[,;\n]+/)) { const t = p.trim().toLocaleLowerCase(tr); if (!t) continue;
      const g = EG_GUN.findIndex(x => t.startsWith(x.slice(0, 3))); if (g < 0) continue;
      const m = /(\d{1,2})[.:](\d{2})\s*[-–]\s*(\d{1,2})[.:](\d{2})/.exec(t), sa = /\((\d+)\)/.exec(t);
      const bas = m ? `${m[1].padStart(2, '0')}:${m[2]}` : '', bit = m ? `${m[3].padStart(2, '0')}:${m[4]}` : '', dk = m ? (+m[3] * 60 + +m[4]) - (+m[1] * 60 + +m[2]) : 0;
      out.push({ gun: g, bas, bit, saat: sa ? +sa[1] : (dk > 0 ? Math.max(1, Math.round(dk / 45)) : 1) }); }
    return out;
  }
  const egHaftalik = x => egSeans(x.seans).reduce((t, s) => t + s.saat, 0);
  const egTarih = t => { const d = new Date(t + 'T12:00:00'); return isNaN(d) ? null : d; };
  const egIso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const egPzt = (ek) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + 7 * (ek || 0)); return d; };
  async function egYukle() { EG.yil = egitimYili(); const v = await oku('evrak:egzersiz:' + EG.yil); EG.V = v && Array.isArray(v.L) ? v : { L: [] }; EG.degisti = false; if (!EG.V.L.find(x => x.id === EG.sec)) EG.sec = (EG.V.L[0] || {}).id || ''; }
  function egPlanOku(R, yilBas) {   // dosya satırlarından plan: tarih (gg.aa.yyyy / gg.aa), ay adı, hafta no, saat, konu (en uzun metin)
    const P = []; let ay = '', S = null;   // S: başlık satırı bulunursa sütunlar (Hafta, Tarih, Saat, Konu)
    const y0 = +String(yilBas || egitimYili()).slice(0, 4);
    for (const r of R) { const H0 = (r || []).map(c => String(c ?? '').replace(/\s+/g, ' ').trim()), H = H0.filter(Boolean); if (!H.length) continue;
      const hn = H0.map(c => norm(c));
      if (!S && hn.some(c => /konu|etkinlik|calisma/.test(c)) && hn.some(c => /^(tarih|hafta|saat|ay)$/.test(c))) { S = { hafta: hn.findIndex(c => /^hafta/.test(c)), saat: hn.findIndex(c => /^(ders )?saat/.test(c)), konu: hn.findIndex(c => /konu|etkinlik|calisma/.test(c)) }; continue; }
      const tum = H.join(' '), k = tum.toLocaleLowerCase(tr);
      const aB = EG_AY.find(a => new RegExp('(^|[^a-zçğıöşü])' + a + '([^a-zçğıöşü]|$)').test(k)); if (aB) ay = aB;
      const dm = /(\d{1,2})[./](\d{1,2})(?:[./](\d{2,4}))?/.exec(tum); let tarih = '';
      if (dm && +dm[2] >= 1 && +dm[2] <= 12 && +dm[1] >= 1 && +dm[1] <= 31) { let yy = dm[3] ? +dm[3] : (+dm[2] >= 8 ? y0 : y0 + 1); if (yy < 100) yy += 2000; tarih = `${yy}-${String(+dm[2]).padStart(2, '0')}-${String(+dm[1]).padStart(2, '0')}`; ay = EG_AY[+dm[2] - 1]; }
      const hm0 = /(\d{1,2})\s*\.?\s*hafta/.exec(k), hS = S && S.hafta >= 0 ? /^(\d{1,2})/.exec(H0[S.hafta] || '') : null, hm = hm0 || hS;
      const sm = S && S.saat >= 0 ? (/^\d{1,2}$/.test(H0[S.saat] || '') ? H0[S.saat] : '') : H.find(c => /^\d{1,2}$/.test(c) && +c > 0 && +c <= 6);
      const konu = S && S.konu >= 0 && (H0[S.konu] || '').length > 3 ? H0[S.konu] : H.filter(c => !/^\d{1,2}([./]\d{1,2}([./]\d{2,4})?)?$/.test(c) && !EG_AY.includes(c.toLocaleLowerCase(tr)) && !/^\d+\s*\.?\s*hafta$/i.test(c) && !EG_GUN.includes(c.toLocaleLowerCase(tr))).sort((a, b) => b.length - a.length)[0] || '';
      if (konu.length < 4 || /^(ay|hafta|tarih|saat|gün|konu|çalışma konusu|etkinlik|açıklama|sıra)$/i.test(konu) || (!tarih && !hm)) continue;
      P.push({ tarih, ay, hafta: hm ? +hm[1] : '', saat: sm ? +sm : '', konu }); }
    return P;
  }
  async function egCiz() {
    if (!EG.V || EG.yil !== egitimYili()) { kok.innerHTML = '<div class="soluk">Yükleniyor…</div>'; try { await egYukle(); } catch (e) { kok.innerHTML = bas('Evraklar') + evSekmeler() + `<div class="kart">${kurulumHata(e)}</div>`; return; } }
    const L = EG.V.L, x = L.find(q => q.id === EG.sec), O = ogretmenler();
    const durumEt = d => { const q = EG_DURUM.find(z => z[0] === d) || EG_DURUM[0]; return `<span style="font-size:11px;padding:2px 9px;border-radius:99px;background:${q[2]}22;color:${q[2]}">${q[1]}</span>`; };
    const ogrS = q => { const n = (q.ogr || []).length, m = egMin(q); return `${n}${m ? ` <small style="color:${n < m ? '#ff8a8a' : 'var(--soluk)'}">(en az ${m})</small>` : ''}`; };
    const saatOg = {}; L.filter(q => q.durum !== 'kapandi' && q.ogretmen).forEach(q => { saatOg[q.ogretmen] = (saatOg[q.ogretmen] || 0) + egHaftalik(q); });
    const uyari = [...Object.entries(saatOg).filter(([, s]) => s > 6).map(([o, s]) => `${esc(C.baslik(o))}: haftada ${s} saat (en çok 6).`),
      ...L.filter(q => q.durum !== 'kapandi' && egMin(q) && (q.ogr || []).length < egMin(q)).map(q => `${esc(q.ad || 'Adsız')}: ${(q.ogr || []).length} öğrenci, en az ${egMin(q)} olmalı.`)];
    // bu hafta
    const pzt = egPzt(EG.hafta), gunler = Array.from({ length: 7 }, (_, i) => { const d = new Date(pzt); d.setDate(pzt.getDate() + i); return d; });
    const hsVar = L.some(q => q.durum !== 'kapandi' && egSeans(q.seans).some(s => s.gun >= 5)), gS = hsVar ? 7 : 5;
    const hafta = gunler.slice(0, gS).map((d, i) => { const t = egIso(d); const K = L.map((q, k) => [q, k]).filter(([q]) => q.durum !== 'kapandi' && (!q.acilis || q.acilis <= t)).flatMap(([q, k]) => egSeans(q.seans).filter(s => s.gun === i).map(s => ({ q, k, s, p: (q.plan || []).find(p => p.tarih === t) })));
      return `<div class="eg-gun"><b>${EG_GK[i]} ${d.getDate()}</b>${K.map(({ q, k, s, p }) => `<button class="eg-ks" style="--r:${EG_RENK[k % EG_RENK.length]}" data-egsec="${esc(q.id)}"><b>${esc(q.ad || 'Adsız')}</b><small>${esc(s.bas && s.bit ? s.bas.replace(':', '.') + '-' + s.bit.replace(':', '.') : s.saat + ' saat')}${q.yer ? ' · ' + esc(q.yer) : ''}</small>${p ? esc(p.konu) : ''}${q.durum === 'onay' ? '<i>onay bekliyor</i>' : ''}</button>`).join('')}</div>`; }).join('');
    const son = new Date(gunler[6]), ayK = d => `${d.getDate()} ${EG_AY[d.getMonth()].replace(/^./, c => c.toLocaleUpperCase(tr))}`;
    // plan
    let planH = '';
    if (x) { const P = (x.plan || []).map((p, i) => ({ ...p, i })).sort((a, b) => (a.tarih || '9') .localeCompare(b.tarih || '9') || (+a.hafta || 0) - (+b.hafta || 0));
      const grup = p => { if (EG.gor === 'ay') { const d = p.tarih ? egTarih(p.tarih) : null; return d ? `${EG_AY[d.getMonth()].toLocaleUpperCase(tr)} ${d.getFullYear()}` : (p.ay ? p.ay.toLocaleUpperCase(tr) : 'TARİHSİZ'); }
        if (p.tarih) { const d = egTarih(p.tarih); const z = new Date(d); z.setDate(d.getDate() - ((d.getDay() + 6) % 7)); const s = new Date(z); s.setDate(z.getDate() + 6); return `${ayK(z)} – ${ayK(s)} haftası`; } return p.hafta ? `${p.hafta}. hafta` : 'TARİHSİZ'; };
      const G = new Map(); P.forEach(p => { const g = grup(p); if (!G.has(g)) G.set(g, []); G.get(g).push(p); });
      planH = P.length ? `<div class="id-kaydir"><table class="eg-pl"><thead><tr><th style="width:56px">Hafta</th><th style="width:150px">Tarih</th><th style="width:60px">Saat</th><th>Çalışma konusu</th><th style="width:34px"></th></tr></thead><tbody>
        ${[...G].map(([g, A]) => `<tr class="eg-ay"><td colspan="5">${esc(g)} · ${A.reduce((t, p) => t + (+p.saat || 0), 0)} saat</td></tr>${A.map(p => `<tr><td><input data-eg="p|${p.i}|hafta" value="${esc(p.hafta)}" style="width:44px"></td><td><input type="date" data-eg="p|${p.i}|tarih" value="${esc(p.tarih)}"></td><td><input data-eg="p|${p.i}|saat" inputmode="numeric" value="${esc(p.saat)}" style="width:44px"></td><td><input data-eg="p|${p.i}|konu" value="${esc(p.konu)}" style="width:100%"></td><td><button class="bag" data-egpsil="${p.i}" aria-label="Satırı sil" style="color:var(--kirmizi)">×</button></td></tr>`).join('')}`).join('')}</tbody></table></div>`
        : '<div class="soluk kucuk" style="margin-top:8px">Henüz plan yok. Öğretmenin plan dosyasını yükleyin ya da metnini yapıştırın.</div>'; }
    kok.innerHTML = bas('Evraklar', 'Egzersiz Çalışmaları · ' + esc(EG.yil), '<button class="ikincil" data-egx="yonetmelik">Yönetmelik bilgileri</button><button class="ikincil" data-egx="excel">Excel</button><button class="ikincil" data-egx="yazdir">Yazdır</button><button class="ikincil" data-egx="kaydet">Kaydet</button><button class="birincil" data-egx="yeni">+ Yeni egzersiz</button>') + evSekmeler() +
      `<div class="kart id-not">Ders dışı egzersiz çalışmaları (spor, halk oyunları, güzel sanatlar, izcilik). Öğretmenin getirdiği plan dosyasını (PDF, Word, Excel) yükleyin: <b>aylık ve haftalık plan dosyadan okunur</b>, düzeltip kaydedersiniz. Haftada en çok 6 saat ve dala göre en az öğrenci sayısı denetlenir.${EG.degisti ? ' <b style="color:#ffd43b">Kaydedilmemiş değişiklik var.</b>' : ''}</div>
      <div class="kart">${L.length ? `<div class="soluk kucuk" style="margin-bottom:6px">${L.length} egzersiz · ${L.filter(q => q.durum === 'acik').length} açık · ${L.filter(q => q.durum === 'onay').length} onay bekliyor</div>
        <div class="eg-sat eg-bas"><span>Egzersiz</span><span>Öğretmen</span><span>Açılış</span><span>Haftalık</span><span>Öğrenci</span><span>Durum</span></div>
        ${L.map(q => `<button class="eg-sat ${q.id === EG.sec ? 'secili' : ''}" data-egsec="${esc(q.id)}"><b>${esc(q.ad || 'Adsız egzersiz')}</b><span>${esc(C.baslik(q.ogretmen || '—'))}</span><span>${esc(q.acilis ? tGos(q.acilis) : '—')}</span><span>${egHaftalik(q)} saat${egSeans(q.seans).length ? ' · ' + egSeans(q.seans).map(s => EG_GK[s.gun]).join(', ') : ''}</span><span>${ogrS(q)}</span><span>${durumEt(q.durum)}</span></button>`).join('')}`
        : '<div class="soluk">Henüz egzersiz yok. <b>+ Yeni egzersiz</b> ile ekleyin.</div>'}
        ${uyari.length ? `<div class="kucuk" style="margin-top:10px;color:#ff8a8a;line-height:1.7">${uyari.join('<br>')}</div>` : ''}<div id="idBilgi" class="id-bilgi"></div></div>
      <div class="eg-iki">
      ${x ? `<div class="kart" style="margin:0"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center"><b style="font-size:16px">${esc(x.ad || 'Adsız egzersiz')}</b>${x.dosya ? `<span class="soluk kucuk">Plan: ${esc(x.dosya.ad)} · ${esc(tGos(x.dosya.t))} yüklendi</span>` : ''}</div>
        <datalist id="egOgrt">${O.map(o => `<option value="${esc(o.ad)}">${esc(o.brans || '')}</option>`).join('')}</datalist><datalist id="egDal">${Object.keys(EG_MIN).map(a => `<option value="${esc(C.baslik(a))}">`).join('')}</datalist>
        <div class="id-form" style="margin-top:8px">
          <label>Egzersizin adı<input data-eg="ad" value="${esc(x.ad || '')}" placeholder="ör. Voleybol · Kız takımı"></label>
          <label>Öğretmen<input data-eg="ogretmen" list="egOgrt" value="${esc(x.ogretmen || '')}"></label>
          <label>Açılış tarihi<input type="date" data-eg="acilis" value="${esc(x.acilis || '')}"></label>
          <label>Alan<select data-eg="alan">${EG_ALAN.map(a => `<option ${x.alan === a ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select></label>
          <label>Dal<input data-eg="dal" list="egDal" value="${esc(x.dal || '')}" placeholder="ör. Voleybol"></label>
          <label>Yer<input data-eg="yer" value="${esc(x.yer || '')}" placeholder="ör. Spor salonu"></label>
          <label>Onay tarihi<input type="date" data-eg="onayTarih" value="${esc(x.onayTarih || '')}"></label>
          <label>Onay sayısı<input data-eg="onaySayi" value="${esc(x.onaySayi || '')}"></label>
          <label>Durum<select data-eg="durum">${EG_DURUM.map(([k, a]) => `<option value="${k}" ${x.durum === k ? 'selected' : ''}>${a}</option>`).join('')}</select></label>
          <label class="genis" style="grid-column:1/-1">Gün ve saat <span class="soluk kucuk">· virgülle ayırın, ders saati parantezde: Salı 15.30-17.10 (2), Perşembe 15.30-17.10 (2)</span><input data-eg="seans" value="${esc(x.seans || '')}"></label>
          <label class="genis" style="grid-column:1/-1">Öğrenci numaraları <span class="soluk kucuk">· ${(x.ogr || []).length} öğrenci${(x.ogr || []).length ? ': ' + esc((x.ogr || []).slice(0, 8).map(n => { const o = OGR.find(q => String(q.no) === String(n)); return o ? C.baslik(o.ad) : n + ' (bulunamadı)'; }).join(', ')) + ((x.ogr || []).length > 8 ? '…' : '') : ''}</span><input data-eg="ogr" value="${esc((x.ogr || []).join(', '))}" placeholder="ör. 101, 245, 312"></label></div>
        <div class="dugmeler" style="justify-content:flex-start;margin-top:10px;flex-wrap:wrap"><label class="ikincil" style="cursor:pointer">Plan dosyasını yükle<input type="file" data-egdosya="1" accept=".pdf,.docx,.xlsx,.xls,.csv,.txt" style="display:none"></label><button class="ikincil" data-egx="yapistir">Plan metnini yapıştır</button><button class="ikincil" data-egx="satir">+ Plan satırı</button><button class="ikincil" data-egx="tekyaz">Bu egzersizi yazdır</button><button class="bag" data-egx="sil" style="color:var(--kirmizi)">Egzersizi sil</button></div>
        <div class="cipler" style="margin:12px 0 4px"><button class="cip ${EG.gor === 'ay' ? 'secili' : ''}" data-eggor="ay">Aylık plan</button><button class="cip ${EG.gor === 'hafta' ? 'secili' : ''}" data-eggor="hafta">Haftalık plan</button></div>${planH}</div>`
        : '<div class="kart soluk" style="margin:0">Listeden bir egzersiz seçin.</div>'}
      <div class="kart" style="margin:0"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:16px">${EG.hafta === 0 ? 'Bu hafta' : 'Hafta'} · ${ayK(gunler[0])} – ${ayK(son)}</b><span><button class="bag" data-eghafta="-1" aria-label="Önceki hafta"><ok-s></ok-s></button> <button class="bag" data-eghafta="0">Bugün</button> <button class="bag" data-eghafta="1" aria-label="Sonraki hafta"><ok-r></ok-r></button></span></div>
        <div class="eg-hf" style="grid-template-columns:repeat(${gS},minmax(0,1fr))">${hafta}</div>
        ${Object.keys(saatOg).length ? `<div class="kucuk" style="margin-top:10px;line-height:1.7"><b>Öğretmen başına haftalık saat</b><br>${Object.entries(saatOg).map(([o, s]) => `<span style="${s > 6 ? 'color:#ff8a8a' : ''}">${esc(C.baslik(o))} ${s} / 6</span>`).join(' · ')}</div>` : ''}</div></div>`;
  }
  function egGirdi(ev) {
    const t = ev.target, x = EG.V && EG.V.L.find(q => q.id === EG.sec); if (!x) return; const k = t.dataset.eg;
    if (k.startsWith('p|')) { const [, i, a] = k.split('|'), p = (x.plan || [])[+i]; if (p) { p[a] = t.value; EG.degisti = true; EV.degisti = true; } return; }
    if (k === 'ogr') { x.ogr = [...new Set(t.value.split(/[\s,;]+/).map(s => s.replace(/\D/g, '')).filter(Boolean).map(s => String(+s)))]; EG.degisti = true; EV.degisti = true; return; }
    x[k] = t.value; EG.degisti = true; EV.degisti = true; if (ev.type === 'change' || t.tagName === 'SELECT' || t.type === 'date') egCiz();
  }
  async function egPlanEkle(R, ad) {
    const x = EG.V.L.find(q => q.id === EG.sec); if (!x) return;
    const P = egPlanOku(R, EG.yil); if (!P.length) { bilgi('Dosyada plan satırı bulunamadı (tarih ya da "1. hafta" ve konu olan satırlar aranır). Satırları "+ Plan satırı" ile elle ekleyebilirsiniz.', 'kirmizi'); return; }
    if ((x.plan || []).length && !await onayla(`Bu egzersizin ${(x.plan || []).length} satırlık planı, dosyadan okunan ${P.length} satırla değiştirilsin mi?`)) return;
    x.plan = P; if (ad) x.dosya = { ad, t: bugun() }; EG.degisti = true; egCiz(); bilgi(`${P.length} plan satırı okundu. Kontrol edip Kaydet'e basın.`, 'yesil');
  }
  async function egDosya(ev) { const f = ev.target.files && ev.target.files[0]; ev.target.value = ''; if (!f) return; try { await egPlanEkle(await dosyaSatirlar(f), f.name); } catch (e) { bilgi('Dosya okunamadı: ' + C.hataYaz(e), 'kirmizi'); } }
  function egBelge(tek) {
    const L = tek ? EG.V.L.filter(q => q.id === EG.sec) : EG.V.L;
    const liste = `<section class="sy">${dyUst()}<h1>DERS DIŞI EGZERSİZ ÇALIŞMALARI</h1><table><thead><tr><th style="width:8mm">#</th><th>Egzersiz</th><th>Öğretmen</th><th style="width:22mm">Açılış</th><th>Gün ve saat</th><th style="width:14mm">Saat</th><th style="width:16mm">Öğrenci</th><th style="width:22mm">Durum</th></tr></thead><tbody>
      ${L.map((q, i) => `<tr><td style="text-align:center">${i + 1}</td><td><b>${esc(q.ad || '')}</b><br><span style="color:#555">${esc([q.alan, q.dal].filter(Boolean).join(' · '))}</span></td><td>${esc(C.baslik(q.ogretmen || ''))}</td><td style="text-align:center">${esc(q.acilis ? tGos(q.acilis) : '')}</td><td>${esc(q.seans || '')}${q.yer ? '<br>' + esc(q.yer) : ''}</td><td style="text-align:center">${egHaftalik(q)}</td><td style="text-align:center">${(q.ogr || []).length}</td><td>${esc((EG_DURUM.find(z => z[0] === q.durum) || EG_DURUM[0])[1])}</td></tr>`).join('')}</tbody></table>
      <div class="imz"><div></div><div>${esc(MUDUR)}<br>Okul Müdürü</div></div></section>`;
    const planlar = L.filter(q => (q.plan || []).length).map(q => { const P = q.plan.slice().sort((a, b) => (a.tarih || '9').localeCompare(b.tarih || '9') || (+a.hafta || 0) - (+b.hafta || 0)); let ay = '';
      return `<section class="sy">${dyUst()}<h1>${esc(BUYUK(q.ad || 'EGZERSİZ'))} · AYLIK ÇALIŞMA PLANI</h1><div class="top" style="margin-bottom:3mm">Öğretmen: <b>${esc(C.baslik(q.ogretmen || ''))}</b> · ${esc([q.alan, q.dal].filter(Boolean).join(' · '))} · ${esc(q.seans || '')}${q.yer ? ' · ' + esc(q.yer) : ''}</div>
        <table><thead><tr><th style="width:14mm">Hafta</th><th style="width:30mm">Tarih</th><th style="width:12mm">Saat</th><th>Çalışma konusu</th></tr></thead><tbody>
        ${P.map(p => { const d = p.tarih ? egTarih(p.tarih) : null, a = d ? `${EG_AY[d.getMonth()].toLocaleUpperCase(tr)} ${d.getFullYear()}` : (p.ay || '').toLocaleUpperCase(tr); const ust = a && a !== ay ? `<tr><td colspan="4" style="background:#eef3fa;font-weight:bold">${esc(a)}</td></tr>` : ''; ay = a || ay;
          return `${ust}<tr><td style="text-align:center">${esc(p.hafta)}</td><td>${d ? esc(tGos(p.tarih) + ' ' + gunAd(p.tarih)) : ''}</td><td style="text-align:center">${esc(p.saat)}</td><td>${esc(p.konu)}</td></tr>`; }).join('')}</tbody></table>
        <div class="imz"><div>${esc(C.baslik(q.ogretmen || ''))}<br>Egzersiz öğretmeni</div><div>${esc(MUDUR)}<br>Okul Müdürü</div></div></section>`; }).join('');
    return dyBelgeKabuk('Egzersiz çalışmaları', (tek ? '' : liste) + planlar || liste, false);
  }
  const EG_YON = `<div class="eg-yon"><h2 style="margin:0 0 4px">Egzersiz çalışmaları · önemli kurallar</h2><div class="soluk kucuk" style="margin-bottom:10px">Dayanak: MEB 19.08.2010 tarih ve 2010/49 sayılı genelge (53578). Her yıl il ve ilçe millî eğitim müdürlüğünün yazısıyla birlikte uygulanır; yeni yılın yazısını kontrol edin.</div>
    <h3>Alanlar</h3><p>İzcilik, beden eğitimi ve spor, halk oyunları, güzel sanatlar (bilim olimpiyatları ve proje çalışmaları da ek ders kapsamında duyuruluyor). Şiir dinletisi, konuşma-yazma, dergi ve gazetecilik, model uçak, bayram ve tören hazırlıkları egzersiz sayılmaz.</p>
    <h3>En az öğrenci sayısı</h3><table class="eg-yt"><tr><td>Futbol</td><td>18</td><td>Hentbol</td><td>14</td><td>Basketbol</td><td>12</td></tr><tr><td>Voleybol</td><td>12</td><td>Atletizm</td><td>12</td><td>Güreş</td><td>10</td></tr><tr><td>Badminton</td><td>8</td><td>Kros</td><td>8</td><td>Judo, karate, tekvando</td><td>7</td></tr>
    <tr><td>Masa tenisi, jimnastik, yüzme</td><td>6</td><td>Satranç, boks, eskrim, kayak</td><td>6</td><td>Halk oyunları</td><td>12</td></tr><tr><td>İzcilik</td><td>12</td><td>Resim, heykel, mimari</td><td>8</td><td>Müzik, edebiyat, tiyatro, drama</td><td>okul müdürlüğü belirler</td></tr></table>
    <p>Öğrenci sayısı en azın altına düşerse egzersiz durdurulur; o tarihten sonra ek ders ödenmez.</p>
    <h3>Saat ve zaman</h3><ul><li>Öğretmene haftada en çok <b>6 saat</b> ek ders ödenir (gündüz ücreti); çalışma yapılmayan süre için ödenmez.</li><li>Okulun yıllık toplam ders saatinin %6'sını geçemez.</li><li>Ders saatleri, boş saatler ve öğle arasında yapılmaz; tam gün okulda ders sonrası ya da hafta sonu yapılır.</li><li>Resmî ve dinî bayramlarda yapılmaz.</li><li>Yer ya da saat değişikliği önceden okul müdürlüğüne yazıyla bildirilir, ilçenin onayı alınır. Yapılamayan çalışma ancak onaylı telafi programıyla yapılır.</li></ul>
    <h3>Öğretmen</h3><ul><li>Her gruba bir öğretmen verilir.</li><li>Müdür, müdür yardımcısı, müdür yetkili öğretmen ve ücretli öğretmen egzersiz ek dersi alamaz.</li><li>Birden çok okulda görevli öğretmen önce kendi okulunda çalışır; birden fazla okul ya da dalda çalışsa da bir kez ödenir.</li><li>Branş dışında çalışacak öğretmen, yeterliğini gösteren belgenin okulca onaylı örneğini plana ekler. İzcilikte MEB İzci Liderliği Sertifikası gerekir.</li><li>Grup sayısından fazla istekli öğretmen varsa öğretmenler kurulu karar verir.</li></ul>
    <h3>Plan ve belgeler</h3><ul><li>Yıllık plan ve aylık programlar her günün çalışmasını ayrı ayrı, saat ve yeriyle gösterir; bilgisayarda yazılır, öğretmene özgüdür (fotokopi ya da ortak imza olmaz). 2+2+2 ya da 3+3 düzeninde hazırlanır.</li><li>Plan üç nüsha; öğretmen ve okul müdürü imzalar, öğrenci listesi eklenir. Her öğrenci için yazılı veli izin belgesi alınır.</li><li>Plan, üst yazıyla ilçe/il millî eğitim müdürlüğünün onayına gönderilir. <b>Onaydan önce çalışma başlamaz, ek ders ödenmez.</b></li><li>Çalışmalar günlük egzersiz defterine işlenir ve imzalanır.</li></ul>
    <h3>Denetim ve kapanış</h3><ul><li>Okul müdürü (ya da müdür yardımcısı) denetimden sorumludur.</li><li>Amacından sapan, hedefine ulaşamayan çalışma durdurulur. Haber vermeden yapılmayan çalışmanın ek dersi ödenmez.</li><li>Yıllık program bitince öğretmen okul müdürlüğüne sonuç raporu verir. Yıl içinde ya da sonunda bir gösteri, sergi ya da turnuva yapılır.</li></ul></div>`;
  async function egTik(b) {
    const d = b.dataset, x = EG.V && EG.V.L.find(q => q.id === EG.sec), k = d.egx;
    if (d.egsec) { EG.sec = d.egsec; egCiz(); return; }
    if (d.eggor) { EG.gor = d.eggor; egCiz(); return; }
    if (d.eghafta != null) { EG.hafta = d.eghafta === '0' ? 0 : EG.hafta + (+d.eghafta); egCiz(); return; }
    if (d.egpsil != null && x) { x.plan.splice(+d.egpsil, 1); EG.degisti = true; egCiz(); return; }
    if (k === 'yonetmelik') { C.pencereAc(EG_YON); return; }
    if (k === 'yeni') { const q = { id: uid(), ad: '', alan: EG_ALAN[0], dal: '', ogretmen: '', acilis: bugun(), onayTarih: '', onaySayi: '', yer: '', seans: '', durum: 'onay', ogr: [], plan: [] }; EG.V.L.push(q); EG.sec = q.id; EG.degisti = true; egCiz(); setTimeout(() => { const i = kok.querySelector('[data-eg="ad"]'); if (i) i.focus(); }, 30); return; }
    if (k === 'kaydet') { try { await yaz('evrak:egzersiz:' + EG.yil, EG.V); EG.degisti = false; EV.degisti = false; egCiz(); bilgi('Kaydedildi.', 'yesil'); } catch (e) { bilgi('Kaydedilemedi: ' + C.hataYaz(e), 'kirmizi'); } return; }
    if (k === 'excel') { indir('Egzersiz çalışmaları ' + EG.yil, [['Egzersiz', 'Alan', 'Dal', 'Öğretmen', 'Açılış', 'Onay tarihi', 'Onay sayısı', 'Gün ve saat', 'Haftalık saat', 'Yer', 'Öğrenci sayısı', 'Durum'], ...EG.V.L.map(q => [q.ad || '', q.alan || '', q.dal || '', C.baslik(q.ogretmen || ''), q.acilis ? tGos(q.acilis) : '', q.onayTarih ? tGos(q.onayTarih) : '', q.onaySayi || '', q.seans || '', egHaftalik(q), q.yer || '', (q.ogr || []).length, (EG_DURUM.find(z => z[0] === q.durum) || EG_DURUM[0])[1]])]); return; }
    if (k === 'yazdir') { if (!EG.V.L.length) return; C.belgeOnizle(egBelge(false), 'Egzersiz çalışmaları', false); return; }
    if (!x) return;
    if (k === 'tekyaz') { C.belgeOnizle(egBelge(true), (x.ad || 'Egzersiz') + ' · plan', false); return; }
    if (k === 'satir') { x.plan = x.plan || []; x.plan.push({ tarih: '', ay: '', hafta: '', saat: '', konu: '' }); EG.degisti = true; egCiz(); return; }
    if (k === 'yapistir') { const m = await girdiAl('Plan metnini yapıştırın (her satırda tarih ya da "1. hafta" ve çalışma konusu):', ''); if (!m || !m.trim()) return; await egPlanEkle(m.split(/\r?\n/).map(s => s.split(/\t|\s{2,}|;|\|/)), ''); return; }
    if (k === 'sil') { if (!await onayla(`"${x.ad || 'Adsız egzersiz'}" silinsin mi? Kaydet'e basınca kalıcı olur.`)) return; EG.V.L = EG.V.L.filter(q => q !== x); EG.sec = (EG.V.L[0] || {}).id || ''; EG.degisti = true; egCiz(); return; }
  }
  // ---- İzin Belgesi (Veli Beyanıdır) · okulun basılı formunun aynısı; öğrenci seçilirse şube, numara ve ad doldurulur
  function izCiz() {
    const S = evSiniflar(), L = OGR.filter(o => o.sinif === EV.izSinif).sort((a, b) => (+a.no) - (+b.no));
    kok.innerHTML = bas('Evraklar', 'İzin Belgesi · Veli Beyanıdır', '<button class="ikincil" data-izx="bos">Boş yazdır</button><button class="birincil" data-izx="yazdir">Yazdır</button>') + evSekmeler() +
      `<div class="kart id-not">Okulun <b>Veli Beyanıdır</b> izin formu. <b>Boş yazdır</b> ile elle doldurulacak form çıkar. Öğrenci seçilirse şube, numara ve öğrenci adı formda yazılı gelir.</div>
      <div class="kart"><span class="id-et" style="margin-top:0">Sınıf</span><div class="cipler id-sinif"><button class="cip ${!EV.izSinif ? 'secili' : ''}" data-izsinif="">Seçme (boş form)</button>${S.map(x => `<button class="cip ${EV.izSinif === x ? 'secili' : ''}" style="border-color:${SVR[seviye(x)]}" data-izsinif="${esc(x)}">${esc(x)}</button>`).join('')}</div>
      ${EV.izSinif ? `<span class="id-et">Öğrenci</span>${L.length ? `<div class="id-ogr">${L.map(o => `<button data-izno="${esc(o.no)}" style="${String(EV.izNo) === String(o.no) ? 'border-color:#ffd43b;background:rgba(255,212,59,.12)' : ''}"><b>${esc(o.no)}</b>${esc(o.ad)}</button>`).join('')}</div>` : '<div class="soluk kucuk">Bu sınıfta öğrenci bulunamadı.</div>'}` : ''}
      <div id="idBilgi" class="id-bilgi"></div></div>
      <div class="kart" style="background:#fff;padding:0;overflow:hidden"><iframe id="izOniz" title="İzin belgesi önizleme" style="width:100%;height:1000px;border:0;background:#fff"></iframe></div>`;
    const fr = kok.querySelector('#izOniz'); if (fr) fr.srcdoc = izBelge();
  }
  function izBelge(bos) {
    const o = !bos && EV.izSinif && EV.izNo ? OGR.find(x => x.sinif === EV.izSinif && String(x.no) === String(EV.izNo)) : null;
    const yil = new Date().getFullYear(), [sv, sb] = o ? o.sinif.split('-') : ['', ''];
    const d = (v, n) => v ? `<b class="dl">${esc(v)}</b>` : '.'.repeat(n);
    const sat = `<tr><td>…. / …. / ${yil}</td><td></td></tr>`;
    return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Veli Beyanıdır</title><style>
@page{size:A4 portrait;margin:18mm 20mm}*{box-sizing:border-box}body{font-family:"Times New Roman",Times,serif;font-size:12.5pt;color:#000;margin:0;padding:18mm 20mm;line-height:1.6}
@media print{body{padding:0}}h1{text-align:center;font-size:17pt;font-weight:normal;letter-spacing:.5px;margin:2mm 0 7mm;padding:3mm 0}.lg{position:absolute;left:0;top:50%;transform:translateY(-50%);height:18mm}
.mud{display:flex;justify-content:center;align-items:flex-end;gap:16mm;font-weight:bold;font-size:11.5pt;margin-bottom:8mm}.mud span:last-child{margin-top:4mm}
p{margin:0 0 3mm;text-align:justify;text-indent:16mm}.kal{font-family:Calibri,Arial,sans-serif;font-weight:bold}.dl{font-weight:bold}
.alt{display:flex;justify-content:space-between;margin-top:12mm}.sol div{margin-bottom:5mm}.sag{text-align:center;width:65mm}.sag .t{margin-bottom:20mm;text-align:right}
.alt u{text-decoration:underline}table{border-collapse:collapse;margin-top:10mm;width:120mm}td,th{border:1.2px solid #000;padding:3mm 4mm;font-weight:normal;text-align:left}th{text-align:center}td:first-child{width:38mm;text-align:center}
</style></head><body>
<div style="position:relative"><img class="lg" src="${LOGO()}" alt=""><h1>VELİ BEYANIDIR</h1></div>
<div class="mud"><span>ÜMRANİYE MERKEZ ANADOLU LİSESİ MÜDÜRLÜĞÜNE</span><span>ÜMRANİYE</span></div>
<p>Okulunuz ${d(sv, 5)}/${d(sb, 5)} şubesi ${d(o && o.no, 7)} numaralı öğrencisi ${d(o && o.ad, 60)}’nın velisiyim. Öğrencim aşağıda belirttiğim tarihlerde mazereti nedeniyle …… (………) gün süreyle bilgim dahilinde okula gelememiştir/ gelemeyecektir.</p>
<p>Bugün itibariyle özürlü devamsızlık süresi …….. gün, özürsüz devamsızlık süresi ………… gündür. 08/09/2023 tarih ve 32303 sayılı Resmi Gazetede yayımlanan Milli Eğitim Bakanlığı Ortaöğretim Kurumları Yönetmeliğinin <span class="kal">“Devamsızlık süresi özürsüz 10 günü, toplamda 30 günü aşan öğrenciler, ders puanları ne olursa olsun başarısız sayılır”</span> hükmünü bildiğimi ve madde 36 (5) fıkrası gereğince belirttiğim tarihte / tarihlerde izinli sayılmasını arz ederim.</p>
<div class="alt"><div class="sol"><div><u>ADRES :</u> ……………………………… ……………</div><div>…………………………………………… ……………</div><div>…………………………………………… ……………</div><div><u>TELEFON :</u> ………………………………………</div></div>
<div class="sag"><div class="t">……/ ……/ ${yil}</div><div>…………………………………</div><div>Veli Adı Soyadı / İmzası</div></div></div>
<table><tr><th>TARİH</th><th>MAZERET (DEVAMSIZLIK NEDENİ)</th></tr>${sat.repeat(5)}</table>
</body></html>`;
  }

  // ---- Faaliyetli Öğrenci Belgesi (Öğrenci Faaliyet Görev Uygunluk Belgesi) · okulun basılı formunun aynısı
  function faCiz() {
    const F = EV.fa, S = evSiniflar(), L = OGR.filter(o => o.sinif === F.sinif).sort((a, b) => (+a.no) - (+b.no)), sec = new Set(F.ogr.map(o => o.sinif + '|' + o.no)), Og = ogretmenler();
    const alan = (k, ad, ek = '') => `<label>${ad}<input data-fa="${k}" value="${esc(F[k] || '')}" ${ek}></label>`;
    kok.innerHTML = bas('Evraklar', 'Faaliyetli Öğrenci Belgesi · Öğrenci Faaliyet Görev Uygunluk Belgesi', '<button class="ikincil" data-fax="bos">Boş yazdır</button><button class="ikincil" data-fax="temizle">Temizle</button><button class="birincil" data-fax="yazdir">Yazdır</button>') + evSekmeler() +
      `<div class="kart id-not">Okulun <b>Öğrenci Faaliyet Görev Uygunluk Belgesi</b>. <b>Boş yazdır</b> elle doldurulacak formu verir. Öğretmen, etkinlik ve öğrenciler seçilirse formda yazılı gelir; 30'dan fazla öğrenci ikinci sayfaya geçer. Katılım durumu sütunu elle doldurulur.</div>
      <div class="kart"><div class="id-form">${alan('ogretmen', 'Öğretmenin adı soyadı', 'list="faOgr"')}${alan('brans', 'Branşı')}${alan('gorev', 'Görevi', 'placeholder="ör. Öğretmen, Kulüp danışmanı"')}
        ${alan('etkinlik', 'Görevin / etkinliğin adı')}<label>Görevin tarihi<input type="date" data-fa="tarih" value="${esc(F.tarih || '')}"></label>${alan('saat', 'Saat aralığı', 'placeholder="ör. 09:00 – 12:00"')}</div>
        <datalist id="faOgr">${Og.map(o => `<option value="${esc(o.ad)}">${esc(o.brans)}</option>`).join('')}</datalist></div>
      <div class="kart"><span class="id-et" style="margin-top:0">Öğrenci ekle · sınıf seçin, öğrencilere tıklayın</span><div class="cipler id-sinif">${S.map(x => `<button class="cip ${F.sinif === x ? 'secili' : ''}" style="border-color:${SVR[seviye(x)]}" data-fasinif="${esc(x)}">${esc(x)}</button>`).join('')}</div>
        ${F.sinif ? (L.length ? `<div class="id-ogr" style="margin-top:8px">${L.map(o => `<button data-faekle="${esc(o.no)}" style="${sec.has(o.sinif + '|' + o.no) ? 'border-color:#ffd43b;background:rgba(255,212,59,.12)' : ''}"><b>${esc(o.no)}</b>${esc(o.ad)}</button>`).join('')}</div>` : '<div class="soluk kucuk">Bu sınıfta öğrenci bulunamadı.</div>') : ''}
        <span class="id-et">Seçilen öğrenciler · ${F.ogr.length}</span>${F.ogr.length ? `<div class="cipler">${F.ogr.map((o, i) => `<button class="cip mini" data-facikar="${i}" title="Çıkar">${i + 1}. ${esc(o.sinif)} · ${esc(o.no)} ${esc(o.ad)} ✕</button>`).join('')}</div>` : '<div class="soluk kucuk">Henüz öğrenci seçilmedi.</div>'}
        <div id="idBilgi" class="id-bilgi"></div></div>
      <div class="kart" style="background:#fff;padding:0;overflow:hidden"><iframe id="faOniz" title="Faaliyetli öğrenci belgesi önizleme" style="width:100%;height:1100px;border:0;background:#fff"></iframe></div>`;
    const fr = kok.querySelector('#faOniz'); if (fr) fr.srcdoc = faBelge();
  }
  // Ders Zaman Çizelgesi (26 Kasım 2026): saatler elle yazılmaz, hesaplanır. Başlangıç, ders ve teneffüs süresi, öğle arasının yeri
  // girilir; çizelge, Cuma farkı ve DYK saatleri kendiliğinden çıkar. Çıktı: A4 afiş ya da bir A4'e iki A5 (sınıf kapıları için).
  // Kayıt: umal_idari 'evrak:zaman:<yıl>'
  const ZC_VAR = () => ({ bas: '07.30', top: 30, topAd: 'Derse Hazırlık ve Bahçede Toplanma', ders: 40, ten: 10, sayi: 8, ogleSonra: 5, ogle: 30, ozel: {}, cuma: 6, dyk: 1, dykBas: '15.00', dykSayi: 2, dykDers: 40, dykTen: 10, boyut: 'a4' });
  const ZC = { V: null, yuk: false };
  const zcDk = s => { const m = /^(\d{1,2})[.:,](\d{2})$/.exec(String(s || '').trim()); return m ? +m[1] * 60 + +m[2] : null; };
  const zcS = d => `${String(Math.floor(d / 60) % 24).padStart(2, '0')}.${String(d % 60).padStart(2, '0')}`;
  function zcHesap(V, ogleSonra) {   // [{ad, g, c, tur}]
    const R = [], b = zcDk(V.bas); if (b == null) return R; let t = b;
    if (+V.top > 0) { R.push({ ad: V.topAd || 'Toplanma', g: t, c: t + +V.top, tur: 'top' }); t += +V.top; }
    for (let i = 1; i <= +V.sayi; i++) {
      R.push({ ad: `${i}. DERS`, g: t, c: t + +V.ders, tur: 'ders', i }); t += +V.ders;
      if (i === +V.sayi) break;
      if (i === +ogleSonra && +V.ogle > 0) { R.push({ ad: 'ÖĞLE ARASI', g: t, c: t + +V.ogle, tur: 'ogle' }); t += +V.ogle; }
      else t += +((V.ozel || {})[i] ?? V.ten);
    }
    return R;
  }
  function zcDyk(V) { const R = [], b = zcDk(V.dykBas); if (!+V.dyk || b == null) return R; let t = b; for (let i = 1; i <= +V.dykSayi; i++) { R.push({ ad: `${i}. DERS`, g: t, c: t + +V.dykDers }); t += +V.dykDers + +V.dykTen; } return R; }
  function zcCumaFark(V) {   // Cuma günü farklı olan satırlar
    if (!+V.cuma || +V.cuma === +V.ogleSonra) return [];
    const N = zcHesap(V, V.ogleSonra), F = zcHesap(V, V.cuma), k = r => r.ad + r.g + '-' + r.c, S = new Set(N.map(k));
    return F.filter(r => !S.has(k(r)));
  }
  async function zcCiz() {
    if (!ZC.yuk) { try { ZC.V = (await oku(`evrak:zaman:${egitimYili()}`)) || null; } catch (e) { ZC.V = null; } ZC.V = Object.assign(ZC_VAR(), ZC.V || {}); ZC.yuk = true; }
    const V = ZC.V, R = zcHesap(V, V.ogleSonra), son = R.length ? R[R.length - 1].c : 0, uyari = zcDk(V.bas) == null ? 'Başlangıç saatini 07.30 biçiminde yazın.' : (+V.dyk && zcDk(V.dykBas) != null && zcDk(V.dykBas) < son ? 'DYK, son ders bitmeden başlıyor.' : '');
    const sy = (k, ad, ek = '') => `<label>${ad}<input type="number" min="0" data-zc="${k}" value="${esc(V[k])}" ${ek}></label>`, tx = (k, ad, ph) => `<label>${ad}<input data-zc="${k}" value="${esc(V[k])}" placeholder="${ph}"></label>`;
    const tenl = Array.from({ length: Math.max(0, +V.sayi - 1) }, (_, j) => j + 1).filter(i => i !== +V.ogleSonra);
    kok.innerHTML = bas('Evraklar', 'Ders Zaman Çizelgesi', '<button class="ikincil" data-zcx="sifirla">Varsayılana dön</button><button class="ikincil" data-zcx="kaydet">Kaydet</button><button class="birincil" data-zcx="yazdir">Yazdır</button>') + evSekmeler() +
      `<div class="kart id-not">Saatleri tek tek yazmayın: <b>başlangıç saati, ders ve teneffüs süresi, öğle arasının yeri</b> girildiğinde çizelge kendiliğinden hesaplanır. Cuma günü öğle arası farklıysa fark eden saatler nota yazılır. Çıktı A4 afiş ya da sınıf kapıları için bir A4'e iki A5 olarak alınır.</div>
      <div class="kart"><span class="id-et" style="margin-top:0">Ders saatleri</span><div class="id-form">${tx('bas', 'Okula giriş / toplanma', '07.30')}${sy('top', 'Toplanma süresi (dk, 0 = yok)')}${tx('topAd', 'Toplanma satırının adı', 'Derse Hazırlık ve Bahçede Toplanma')}${sy('ders', 'Ders süresi (dk)')}${sy('ten', 'Teneffüs (dk)')}${sy('sayi', 'Günlük ders sayısı', 'max="12"')}${sy('ogleSonra', 'Öğle arası kaçıncı dersten sonra')}${sy('ogle', 'Öğle arası (dk, 0 = yok)')}${sy('cuma', 'Cuma öğle arası kaçıncı dersten sonra (0 = aynı)')}</div>
        ${tenl.length ? `<span class="id-et">Teneffüs süresi farklı olanlar <span class="soluk kucuk">· boş bırakılan ${esc(V.ten)} dk</span></span><div class="id-form">${tenl.map(i => `<label>${i}. dersten sonra (dk)<input type="number" min="0" data-zcten="${i}" value="${esc((V.ozel || {})[i] ?? '')}" placeholder="${esc(V.ten)}"></label>`).join('')}</div>` : ''}
        <span class="id-et">DYK (destekleme ve yetiştirme kursu)</span><div class="id-form"><label>DYK çizelgesi<select data-zc="dyk"><option value="1" ${+V.dyk ? 'selected' : ''}>Gösterilsin</option><option value="0" ${!+V.dyk ? 'selected' : ''}>Gösterilmesin</option></select></label>${tx('dykBas', 'DYK başlangıç', '15.00')}${sy('dykSayi', 'DYK ders sayısı')}${sy('dykDers', 'DYK ders süresi (dk)')}${sy('dykTen', 'DYK teneffüs (dk)')}</div>
        <span class="id-et">Çıktı</span><div class="cipler"><button class="cip ${V.boyut === 'a4' ? 'secili' : ''}" data-zcb="a4">A4 afiş</button><button class="cip ${V.boyut === 'a5' ? 'secili' : ''}" data-zcb="a5">Bir A4'e iki A5 (sınıf kapıları)</button></div>
        <div class="soluk kucuk" style="margin-top:8px">Son ders bitişi: <b>${R.length ? zcS(R[R.length - 1].c) : '—'}</b>${uyari ? ' · <span style="color:#fca5a5">' + uyari + '</span>' : ''}</div><div id="idBilgi" class="id-bilgi"></div></div>
      <div class="kart" style="background:#fff;padding:0;overflow:hidden"><iframe id="zcOniz" title="Ders zaman çizelgesi önizleme" style="width:100%;height:1150px;border:0;background:#fff"></iframe></div>`;
    zcOnizle();
  }
  const zcOnizle = () => { const fr = kok.querySelector('#zcOniz'); if (fr) fr.srcdoc = zcBelge(); };
  function zcBelge() {
    const V = ZC.V, R = zcHesap(V, V.ogleSonra), F = zcCumaFark(V), D = zcDyk(V), a5 = V.boyut === 'a5';
    const zil = '<svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="#d4a64a" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/><path d="M12 3v2"/></svg>';
    const tablo = (S, ilk) => `<table><thead><tr><th>${ilk}</th><th>GİRİŞ</th><th>ÇIKIŞ</th></tr></thead><tbody>${S.map(r => `<tr class="${r.tur || ''}"><td class="ad">${esc(r.tur === 'top' ? r.ad : r.ad)}</td><td>${zcS(r.g)}</td><td>${zcS(r.c)}</td></tr>`).join('')}</tbody></table>`;
    const yuz = () => `<section class="sy"><div class="cer"><div class="ic"><div class="tm">
      <div class="bas"><img src="${LOGO()}" alt=""><div><div class="okul">ÜMRANİYE MERKEZ ANADOLU LİSESİ</div><div class="yil"><i></i>${esc(egitimYili())} EĞİTİM ÖĞRETİM YILI<i></i></div></div></div>
      <h1>DERS ZAMAN ÇİZELGESİ</h1><div class="sus"><i></i><b>◆</b><i></i></div>
      ${tablo(R, 'DERSLER')}
      ${F.length ? `<div class="not"><div class="zil">${zil}</div><div><b>NOT:</b> CUMA GÜNLERİ ÖĞLE ARASI ${+V.cuma}. DERSTEN SONRA UYGULANIR.<div class="fk">${F.map(r => `<span>${esc(r.ad)}:</span><span>${zcS(r.g)} – ${zcS(r.c)}</span>`).join('')}</div></div></div>` : ''}
      ${D.length ? `<h2><i></i>DYK ZAMAN ÇİZELGESİ<i></i></h2>${tablo(D, 'DERSLER')}` : ''}</div>
      <div class="mud">${esc(MUDUR.toLocaleUpperCase(tr))}<small>OKUL MÜDÜRÜ</small></div></div></div></section>`;
    const k = a5 ? 0.68 : 1;
    return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Ders Zaman Çizelgesi</title><style>
@page{size:A4 ${a5 ? 'landscape' : 'portrait'};margin:0}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}html,body{margin:0;background:#fff}
body{font-family:Georgia,"Noto Serif","DejaVu Serif","Times New Roman",serif;color:#0f2147}${a5 ? '.sayfa{display:flex;width:297mm;height:210mm}.sy{width:148.5mm;height:210mm}' : '.sy{width:210mm;height:297mm}'}
.sy{padding:${7 * k}mm;page-break-after:always;overflow:hidden}.sy:last-child{page-break-after:auto}
.cer{height:100%;background:#0f2147;padding:${3.2 * k}mm;border-radius:${4 * k}mm}.ic{height:100%;background:#fdfcf8;border:${0.6 * k}mm solid #d4a64a;border-radius:${3 * k}mm;padding:${8 * k}mm ${9 * k}mm ${6 * k}mm;display:flex;flex-direction:column}
.bas{display:flex;align-items:center;gap:${5 * k}mm}.bas img{height:${27 * k}mm}.bas>div{flex:1;text-align:center;padding-right:${10 * k}mm}
.okul{font-size:${15 * k}pt;font-weight:bold;letter-spacing:.4px}.yil{font-size:${12 * k}pt;margin-top:${1.5 * k}mm;display:flex;align-items:center;justify-content:center;gap:${3 * k}mm}.yil i,.sus i,h2 i{display:block;height:.35mm;width:${14 * k}mm;background:#d4a64a}
h1{text-align:center;font-size:${27 * k}pt;margin:${5 * k}mm 0 ${1 * k}mm;letter-spacing:.5px}.sus{display:flex;align-items:center;justify-content:center;gap:${3 * k}mm;color:#d4a64a;font-size:${9 * k}pt;margin-bottom:${5 * k}mm}.sus i{width:${55 * k}mm}
table{width:100%;border-collapse:separate;border-spacing:0;border:${0.5 * k}mm solid #d4a64a;border-radius:${2.5 * k}mm;overflow:hidden}
th{background:#0f2147;color:#fff;font-size:${14 * k}pt;padding:${3.2 * k}mm;border-right:${0.4 * k}mm solid #d4a64a}th:last-child{border-right:0}
td{text-align:center;font-size:${15 * k}pt;padding:${2.2 * k}mm;border-top:${0.3 * k}mm solid #c9c9c9;border-right:${0.3 * k}mm solid #c9c9c9}td:last-child{border-right:0}td.ad{font-size:${13 * k}pt;font-weight:bold;width:40%}
tr.top td.ad{font-weight:normal;font-size:${11 * k}pt}tr.ogle td{background:#e4e8f0;color:#0f2147;font-weight:bold}
.not{display:flex;gap:${4 * k}mm;align-items:center;margin-top:${5 * k}mm;border:${0.4 * k}mm solid #d4a64a;border-radius:${2.5 * k}mm;padding:${3 * k}mm ${4 * k}mm;font-size:${11 * k}pt;background:#fbf7ec}
.zil{flex:none;width:${15 * k}mm;height:${15 * k}mm;border-radius:50%;background:#0f2147;padding:${3 * k}mm}.fk{display:grid;grid-template-columns:auto 1fr;gap:${1 * k}mm ${5 * k}mm;margin-top:${1.5 * k}mm;font-weight:bold}
h2{display:flex;align-items:center;justify-content:center;gap:${4 * k}mm;font-size:${19 * k}pt;margin:${6 * k}mm 0 ${3 * k}mm}h2 i{width:${22 * k}mm}
.mud{margin-top:auto;text-align:center;font-size:${15 * k}pt;font-weight:bold;letter-spacing:.5px;padding-top:${4 * k}mm}.mud small{display:block;font-size:${10 * k}pt;font-weight:normal;letter-spacing:1.5px;margin-top:${1 * k}mm}
</style></head><body>${a5 ? `<div class="sayfa">${yuz()}${yuz()}</div>` : yuz()}<script>(function(){function sig(){document.querySelectorAll('.ic').forEach(function(ic){var tm=ic.querySelector('.tm'),z=1;tm.style.zoom=1;while(ic.scrollHeight>ic.clientHeight+1&&z>0.55){z-=0.02;tm.style.zoom=z;}});}if(document.fonts&&document.fonts.ready)document.fonts.ready.then(sig);sig();window.addEventListener('load',sig);})();<\/script></body></html>`;
  }
  // Öğrenci Kayıt Dosyası (26 Kasım 2026): kayda gelen veliye verilen dosya. Vizyon, misyon ve okul bilgileri okulun resmî sitesinden
  // (umraniyemerkezal.meb.k12.tr › Okulumuz Hakkında) aynen alındı. Öğrenci ve veli bilgileri boş form olarak elle doldurulur.
  const KY = { kopya: 1 };
  function kyCiz() {
    kok.innerHTML = bas('Evraklar', 'Öğrenci Kayıt Dosyası', '<button class="birincil" data-kyx="yazdir">Yazdır</button>') + evSekmeler() +
      `<div class="kart id-not">Kayıt için gelen velilere verilen dosya: kapak, okulumuzun vizyonu, misyonu ve tanıtımı (okulun resmî sitesinden), öğrenci bilgi formu, veli bilgi formu, veli beyanı ve kişisel verilerin korunması bilgilendirmesi. Formlar veli tarafından elle doldurulur.</div>
      <div class="kart"><div class="id-form"><label>Kaç dosya basılsın<input type="number" min="1" max="60" data-ky="kopya" value="${KY.kopya}"></label></div><div id="idBilgi" class="id-bilgi"></div></div>
      <div class="kart" style="background:#fff;padding:0;overflow:hidden"><iframe id="kyOniz" title="Öğrenci kayıt dosyası önizleme" style="width:100%;height:1150px;border:0;background:#fff"></iframe></div>`;
    const fr = kok.querySelector('#kyOniz'); if (fr) fr.srcdoc = kyBelge(1);
  }
  function kyBelge(kopya) {
    const y = egitimYili(), L = LOGO(), sat = (ad, gen) => `<tr><th>${ad}</th><td${gen ? ' colspan="3"' : ''}></td></tr>`, cift = (a, b) => `<tr><th>${a}</th><td></td><th>${b}</th><td></td></tr>`;
    const ust = `<div class="ust"><img class="lg" src="${L}" alt="">T.C.<br>ÜMRANİYE KAYMAKAMLIĞI<br>ÜMRANİYE MERKEZ ANADOLU LİSESİ MÜDÜRLÜĞÜ</div>`;
    const kisi = ad => `<h3>${ad}</h3><table class="f">${cift('Adı soyadı', 'T.C. kimlik no')}${cift('Doğum tarihi', 'Sağ / vefat')}${cift('Öğrenim durumu', 'Mesleği')}${sat('İş yeri ve adresi', 1)}${cift('Cep telefonu', 'E-posta')}</table>`;
    const tek = () => `
<section class="sy kapak"><img src="${L}" alt="" class="kl"><div class="kb">T.C.<br>ÜMRANİYE KAYMAKAMLIĞI<br>ÜMRANİYE MERKEZ ANADOLU LİSESİ MÜDÜRLÜĞÜ</div>
  <div class="kt">ÖĞRENCİ KAYIT DOSYASI</div><div class="ky">${esc(y)} EĞİTİM ÖĞRETİM YILI</div>
  <table class="f kf"><tr><th>Öğrencinin adı soyadı</th><td></td></tr><tr><th>Sınıfı / şubesi</th><td></td></tr><tr><th>Okul numarası</th><td></td></tr><tr><th>Kayıt tarihi</th><td>……/……/20……</td></tr></table>
  <div class="kalt">Yamanevler Mah. Küçüksu Cad. No:32 Ümraniye / İSTANBUL<br>Telefon: (216) 634 04 16 · Faks: (216) 632 88 25 · umraniyemerkezal.meb.k12.tr</div></section>
<section class="sy">${ust}<h1>OKULUMUZ</h1>
  <h2>Vizyonumuz</h2><p class="vm">Toplumu çağdaş uygarlık düzeyine taşımaya aday, birey olabilecek özgüvene sahip, sosyal yönü güçlü, erdemli, anlayışı gelişmiş, başkalarının haklarına saygılı, Vatanını ve Milletini seven bireyler yetiştirmektir.</p>
  <h2>Misyonumuz</h2><p class="vm">Öğrencileri sadece üniversiteye değil aynı zamanda yaşamın her alanında ayakta kalabilen, kendi iradesini ortaya koyabilen, teknolojik, bilimsel, kültürel, modern dünya ihtiyaçlarını benimsemiş öncü ve lider insan olarak yetiştirmektir.</p>
  <h2>Okulumuzu tanıyalım</h2>
  <p>Ümraniye Merkez Anadolu Lisesi, 1965 yılından bu yana Ümraniye'de eğitim veren köklü bir ortaöğretim kurumudur. Okulumuz Millî Eğitim Bakanlığına bağlı bir Anadolu lisesi olup dört yıllık eğitim süresinde öğrencilerimizi yükseköğretime ve hayata hazırlar.</p>
  <table class="f bilgi"><tr><th>Yabancı dil</th><td>İngilizce</td></tr><tr><th>Eğitim ortamları</th><td>Derslikler, fizik laboratuvarı, kütüphane, çok amaçlı salon, revir</td></tr>
  <tr><th>Altyapı</th><td>Doğalgaz ile ısınma, Fatih Projesi fiber internet bağlantısı</td></tr><tr><th>Servis</th><td>Okul servis hizmeti vardır</td></tr>
  <tr><th>Ulaşım</th><td>Üsküdar – Sancaktepe metro hattı Yamanevler istasyonu; İETT otobüsleri Haldun Alagaş durağı</td></tr>
  <tr><th>Adres</th><td>Yamanevler Mah. Küçüksu Cad. No:32 Ümraniye / İSTANBUL</td></tr><tr><th>Telefon / faks</th><td>(216) 634 04 16 / (216) 632 88 25</td></tr><tr><th>İnternet sitesi</th><td>umraniyemerkezal.meb.k12.tr</td></tr></table>
  <h2>Velilerimizden beklentilerimiz</h2><ul>
  <li>Öğrencinin okula düzenli ve zamanında devamını sağlamak; devamsızlığı e-Okul Veli Bilgilendirme Sistemi'nden takip etmek.</li>
  <li>Adres, telefon ve e-posta bilgilerinde değişiklik olduğunda okul idaresine hemen bildirmek.</li>
  <li>Veli toplantılarına katılmak; sınıf rehber öğretmeni ve okul rehberlik servisiyle iş birliği yapmak.</li>
  <li>Öğrencinin sağlık durumu, kullandığı ilaçlar ve özel gereksinimleri hakkında okulu bilgilendirmek.</li>
  <li>Okulun kılık-kıyafet, disiplin ve güvenlik kurallarına öğrencinin uymasını desteklemek.</li></ul></section>
<section class="sy">${ust}<h1>ÖĞRENCİ BİLGİ FORMU</h1>
  <div class="foto">Fotoğraf</div>
  <table class="f ogr">${sat('Adı soyadı', 1)}${cift('T.C. kimlik no', 'Cinsiyeti')}${cift('Doğum yeri', 'Doğum tarihi')}${sat('Mezun olduğu ortaokul', 1)}${cift('Yerleştirme türü', 'Kayıt olduğu sınıf')}</table>
  <table class="f">${sat('Ev adresi', 1)}<tr><th></th><td colspan="3"></td></tr>${cift('Öğrencinin cep telefonu', 'Öğrencinin e-postası')}${cift('Kardeş sayısı', 'Kaçıncı çocuk')}${sat('Okulumuzda okuyan kardeşi (adı, sınıfı)', 1)}${cift('Anne-baba durumu', 'Velayet kimde')}${cift('Kiminle yaşıyor', 'Servis kullanacak mı')}</table>
  <h3>Sağlık bilgileri</h3><table class="f">${sat('Sürekli bir hastalığı var mı', 1)}${sat('Sürekli kullandığı ilaç', 1)}${sat('Alerjisi (ilaç, besin vb.)', 1)}${sat('Kan grubu', 1)}${sat('Okulun bilmesi gereken özel durum', 1)}</table>
  <h3>İlgi ve yetenekler</h3><table class="f">${sat('Hobileri, ilgi alanları', 1)}${sat('Lisanslı spor / sanat dalı', 1)}${sat('Katılmak istediği kulüp', 1)}${sat('Düşündüğü meslek / alan', 1)}</table></section>
<section class="sy">${ust}<h1>VELİ BİLGİ FORMU</h1>
  ${kisi('Annenin bilgileri')}${kisi('Babanın bilgileri')}
  <h3>Velinin bilgileri <span class="ince">(anne veya baba dışında biri veli ise)</span></h3><table class="f">${cift('Adı soyadı', 'Yakınlığı')}${cift('T.C. kimlik no', 'Cep telefonu')}${sat('Adresi', 1)}</table>
  <h3>Acil durumda ulaşılacak kişi</h3><table class="f">${cift('Adı soyadı', 'Yakınlığı')}${cift('Cep telefonu', 'Diğer telefon')}</table>
  <h3>Öğrenciyi okuldan alabilecek kişiler</h3><table class="f"><tr><th class="c">Adı soyadı</th><th class="c">Yakınlığı</th><th class="c">Telefonu</th></tr><tr><td></td><td></td><td></td></tr><tr><td></td><td></td><td></td></tr></table></section>
<section class="sy">${ust}<h1>VELİ BEYANI VE BİLGİLENDİRME</h1>
  <h2>Veli beyanı</h2>
  <p>Bu dosyada verdiğim bilgilerin doğru olduğunu; adres, telefon ve diğer bilgilerimde değişiklik olduğunda okul idaresine bildireceğimi; öğrencimin okula düzenli devamını takip edeceğimi, okul kurallarına uymasını destekleyeceğimi ve veli toplantılarına katılacağımı beyan ederim.</p>
  <h2>Kişisel verilerin korunması hakkında bilgilendirme</h2>
  <p>6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamında bu formlarla alınan öğrenci ve veli bilgileri; öğrencinin kayıt, eğitim öğretim, rehberlik, sağlık, güvenlik ve iletişim işlemlerinin yürütülmesi amacıyla Ümraniye Merkez Anadolu Lisesi Müdürlüğünce işlenir ve saklanır. Bilgiler mevzuatın öngördüğü durumlar dışında üçüncü kişilerle paylaşılmaz. Veli, Kanun'un 11. maddesindeki haklarını okul müdürlüğüne yazılı başvuruyla kullanabilir.</p>
  <h2>Fotoğraf ve görüntü izni</h2>
  <p>Okulda yapılan eğitim, sosyal, kültürel ve sportif etkinliklerde çekilen ve öğrencimin yer aldığı fotoğraf ve görüntülerin okulun resmî internet sitesinde ve resmî tanıtım çalışmalarında kullanılmasına</p>
  <div class="izin"><span>☐ İzin veriyorum</span><span>☐ İzin vermiyorum</span></div>
  <div class="imz"><div>……/……/20……<br><br>Velinin adı soyadı<br><br>İmzası</div></div>
  <h2 style="margin-top:12mm">Okul tarafından doldurulacaktır</h2><table class="f">${cift('Dosyayı teslim alan', 'Teslim tarihi')}${cift('e-Okul kaydı yapıldı', 'Sınıf / şube')}</table>
  <div class="imz"><div>${esc(MUDUR)}<br>Okul Müdürü</div></div></section>`;
    return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Öğrenci Kayıt Dosyası</title><style>
@page{size:A4 portrait;margin:14mm 16mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}body{font-family:"Times New Roman",Times,serif;font-size:11pt;color:#000;margin:0;padding:14mm 16mm}@media print{body{padding:0}}
.sy{page-break-after:always;position:relative}.sy:last-child{page-break-after:auto}.ust{position:relative;text-align:center;font-weight:bold;line-height:1.35;min-height:20mm}.lg{position:absolute;left:0;top:0;height:20mm}
h1{text-align:center;font-size:14pt;letter-spacing:1px;margin:5mm 0 4mm;padding-bottom:2mm;border-bottom:.6mm double #000}h2{font-size:12pt;margin:5mm 0 1.5mm;color:#9b1c1c}h3{font-size:11pt;margin:4mm 0 1.5mm}.ince{font-weight:normal;font-size:10pt}
p{line-height:1.5;text-align:justify;margin:1.5mm 0}.vm{font-style:italic;border-left:1mm solid #9b1c1c;padding:1mm 0 1mm 4mm}ul{margin:1mm 0;padding-left:6mm}li{line-height:1.5;margin:.6mm 0}
table.f{border-collapse:collapse;width:100%}table.f th,table.f td{border:.3mm solid #000;padding:1.6mm 2mm;height:8.5mm;font-size:10.5pt;vertical-align:middle;text-align:left}table.f th{font-weight:bold;width:26%;background:#f2f2f2}table.f td{width:24%}table.f th.c{text-align:center;width:auto}
table.bilgi th{width:28%}table.bilgi td{height:auto}.ogr{width:calc(100% - 36mm)!important}.foto{position:absolute;right:0;top:46mm;width:32mm;height:40mm;border:.3mm solid #000;display:flex;align-items:center;justify-content:center;color:#666;font-size:10pt}
.imz{display:flex;justify-content:flex-end;margin-top:8mm;text-align:center}.imz div{width:70mm}.izin{display:flex;gap:20mm;margin:3mm 0 0 6mm;font-size:12pt}
.kapak{text-align:center;padding-top:22mm;min-height:250mm}.kl{height:52mm}.kb{font-weight:bold;line-height:1.5;margin-top:8mm;font-size:12pt}.kt{font-size:26pt;font-weight:bold;letter-spacing:2px;margin:28mm 0 3mm;color:#13305a}.ky{font-size:13pt;margin-bottom:22mm}
.kf{width:120mm!important;margin:0 auto}.kf th{width:45%!important}.kf td{width:55%!important}.kalt{position:absolute;bottom:0;left:0;right:0;font-size:10pt;line-height:1.5;border-top:.3mm solid #000;padding-top:3mm}
</style></head><body>${Array.from({ length: Math.max(1, Math.min(60, +kopya || 1)) }, tek).join('')}</body></html>`;
  }
  // Dönem Sonu İş ve İşlemleri (26 Kasım 2026): okul matbularından derlenen sabit metin; yalnız tarihler ve saatler değiştirilir.
  // Tarihler ders kesimine göre önerilir; kesim değişince elle değiştirilmemiş tarihler birlikte kayar. Kayıt: umal_idari 'evrak:donemsonu:<yıl>:<1|2>'
  const DS_ALAN = {   // anahtar: [etiket, kesime göre gün farkı (1. dönem), (2. dönem)]
    kesim: ['Ders kesimi (karne günü)', 0, 0], not_son: ['Not girişi son gün', -4, -4], fis_bas: ['Puan çizelgesi kontrolü başlangıç', -4, -4], fis_bit: ['Puan çizelgesi teslimi son gün', -3, -3],
    mazeret_bas: ['Mazeret sınavları başlangıç', -11, -11], mazeret_bit: ['Mazeret sınavları bitiş', -7, -7], gorus_son: ['Karne görüşleri ve sosyal etkinlik girişi son gün', -3, -3],
    onur_son: ['Onur belgesi önerileri son gün', -7, -7], kutuphane_son: ['Kütüphane ödünç vermenin durması', -7, -7], evrak_son: ['Dönem sonu evrak teslimi son gün', -2, -2],
    karne_hazir: ['Karnelerin hazırlanıp teslimi', -1, -1], tatil_bas: ['Tatil başlangıcı', 3, 3], tatil_bit: ['Tatil bitişi', 14, 86],
    mesleki_bas: ['Mesleki çalışma başlangıcı', 3, 3], mesleki_bit: ['Mesleki çalışma bitişi', 7, 14], yeni_bas: ['Derslerin başlaması', 17, 87],
    sor_bas: ['Sorumluluk sınavları başlangıç', 17, 80], sor_bit: ['Sorumluluk sınavları bitiş', 26, 84], zumre_bas: ['Zümre toplantıları', 17, 80] };
  const DS_SAAT = { not_saat: ['Not girişi son saat', '23.59'], rehber_saat: ['Sınıf rehber öğretmenleri okulda', '08.15'], karne_saat: ['Karne dağıtımı', '08.30'], teslim_saat: ['Dağıtılamayan karnelerin teslimi', '09.30'], kurul_saat: ['Öğretmenler kurulu', '15.30'] };
  const DS = { d: '1', V: {}, yuk: {} };
  // saate Türkçe ek: 09.00'da, 08.15'te, 23.59'a, 10.40'a (son okunan sözcüğe göre ünlü uyumu ve sertleşme)
  const dsEk = (saat, tur) => { const m = /(\d{1,2})\D?(\d{2})?/.exec(String(saat || '')); if (!m) return '';
    const sa = +m[1], dk = +(m[2] || 0), n = dk || sa, B = ['sıfır', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'], O = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli'];
    const soz = n % 10 ? B[n % 10] : O[Math.floor(n / 10)] || 'sıfır', un = [...soz].reverse().find(c => 'aeıioöuü'.includes(c)), kalin = 'aıou'.includes(un), sert = /[fstkçşhp]$/.test(soz), unlu = /[aeıioöuü]$/.test(soz);
    return "'" + (tur === 'de' ? (sert ? 't' : 'd') + (kalin ? 'a' : 'e') : (unlu ? 'y' : '') + (kalin ? 'a' : 'e')); };
  const dsGun = (t, n) => { const g = new Date(t + 'T12:00:00'); g.setDate(g.getDate() + n); return g.toISOString().slice(0, 10); };
  function dsKesimOneri(d) {   // 1. dönem: ocak ayının 3. cuması; 2. dönem: haziranın 3. cuması
    const yb = +String(egitimYili()).slice(0, 4), y = yb + 1, ay = d === '1' ? 0 : 5, g = new Date(y, ay, 1, 12); let c = 0;
    while (true) { if (g.getDay() === 5 && ++c === 3) break; g.setDate(g.getDate() + 1); } return g.toISOString().slice(0, 10);
  }
  function dsVeri() {
    const d = DS.d, V = DS.V[d] = DS.V[d] || { el: {} }; V.el = V.el || {}; const kes = V.el.kesim || dsKesimOneri(d), T = {};
    for (const [k, a] of Object.entries(DS_ALAN)) T[k] = V.el[k] || dsGun(kes, a[d === '1' ? 1 : 2]);
    const S = {}; for (const [k, a] of Object.entries(DS_SAAT)) S[k] = (V.el[k] || a[1]); return { T, S, V };
  }
  async function dsCiz() {
    const d = DS.d;
    if (!DS.yuk[d]) { try { DS.V[d] = (await oku(`evrak:donemsonu:${egitimYili()}:${d}`)) || { el: {} }; } catch (e) { DS.V[d] = { el: {} }; } DS.yuk[d] = 1; }
    const { T, S, V } = dsVeri(), deg = k => V.el[k] ? ' <span class="soluk kucuk">· değiştirildi</span>' : '';
    const ta = k => `<label>${DS_ALAN[k][0]}${deg(k)}<input type="date" data-ds="${k}" value="${esc(T[k])}"></label>`;
    const sa = k => `<label>${DS_SAAT[k][0]} (saat)${deg(k)}<input data-ds="${k}" value="${esc(S[k])}" placeholder="${DS_SAAT[k][1]}"></label>`;
    const gr = (ad, ic) => `<span class="id-et">${ad}</span><div class="id-form">${ic}</div>`;
    kok.innerHTML = bas('Evraklar', 'Dönem Sonu İş ve İşlemleri', '<button class="ikincil" data-dsx="sifirla">Önerilen tarihlere dön</button><button class="ikincil" data-dsx="kaydet">Kaydet</button><button class="birincil" data-dsx="yazdir">Yazdır</button>') + evSekmeler() +
      `<div class="kart id-not">Öğretmenlere dağıtılacak <b>dönem sonu iş ve işlemleri</b> yazısı. Metin okul matbularından derlendi ve sabittir; yalnız tarihleri ve saatleri değiştirirsiniz. Ders kesimini değiştirince elle değiştirmediğiniz tarihler ona göre kayar. Yazının sonuna öğretmenlerin imzalayacağı tebellüğ listesi eklenir.</div>
      <div class="kart"><div class="cipler id-sinif"><button class="cip ${d === '1' ? 'secili' : ''}" data-dsd="1">1. dönem sonu (yarıyıl)</button><button class="cip ${d === '2' ? 'secili' : ''}" data-dsd="2">2. dönem sonu (ders yılı sonu)</button></div>
        ${gr('Ders kesimi ve karne', ta('kesim') + ta('karne_hazir') + sa('rehber_saat') + sa('karne_saat') + sa('teslim_saat'))}
        ${gr('Not ve sınav işlemleri', ta('not_son') + sa('not_saat') + ta('mazeret_bas') + ta('mazeret_bit') + ta('fis_bas') + ta('fis_bit'))}
        ${gr('Sınıf rehberliği, etkinlik ve evrak', ta('gorus_son') + ta('onur_son') + ta('evrak_son') + ta('kutuphane_son'))}
        ${gr(d === '1' ? 'Yarıyıl tatili ve 2. dönem' : 'Yaz tatili ve yeni ders yılı', ta('tatil_bas') + ta('tatil_bit') + ta('mesleki_bas') + ta('mesleki_bit') + ta('yeni_bas') + sa('kurul_saat') + ta('sor_bas') + ta('sor_bit') + ta('zumre_bas'))}
        <div id="idBilgi" class="id-bilgi"></div></div>
      <div class="kart" style="background:#fff;padding:0;overflow:hidden"><iframe id="dsOniz" title="Dönem sonu iş ve işlemleri önizleme" style="width:100%;height:1150px;border:0;background:#fff"></iframe></div>`;
    const fr = kok.querySelector('#dsOniz'); if (fr) fr.srcdoc = dsBelge();
  }
  function dsBelge() {
    const d = DS.d, { T, S } = dsVeri(), y = egitimYili(), t = k => `<b>${esc(tGos(T[k]))} ${esc(gunAd(T[k]))}</b>`, ta = k => `<b>${esc(tGos(T[k]))}</b>`, s = k => `<b>${esc(S[k])}</b>`;
    const bir = d === '1', don = bir ? '1. dönem' : '2. dönem', DON = bir ? '1. DÖNEM' : '2. DÖNEM';
    const B = [
      ['Ders öğretmenleri', [
        `Yazılı ve uygulamalı sınav, performans ve proje puanları en geç ${t('not_son')} günü saat ${s('not_saat')}${dsEk(S.not_saat, 'e')} kadar e-Okul'a girilir. Sınava özürsüz olarak girmeyen öğrenciye "G" girilir; e-Okul bu saatten sonra not girişine kapanır.`,
        `Özürlü olarak sınava giremeyen öğrencilerin mazeret sınavları ${ta('mazeret_bas')} – ${ta('mazeret_bit')} tarihleri arasında yapılır ve puanları aynı süre içinde e-Okul'a girilir.`,
        `Proje ödevi alan öğrencilerin proje puanları not girişi son gününe kadar e-Okul'a işlenir. Her derste ${don} için en az iki sınav ve gerekli performans puanlarının girilmiş olduğu kontrol edilir.`,
        `Puan çizelgeleri ${ta('fis_bas')} – ${ta('fis_bit')} tarihlerinde müdür yardımcısından alınır, e-Okul ile karşılaştırılarak kontrol edilir, imzalanıp teslim edilir. Hatalı puan bulunursa düzeltme için dilekçeyle müdürlüğe başvurulur.`,
        `Sınav soruları ve cevap anahtarları, sınav analizleri, zümre ve şube öğretmenler kurulu tutanakları ile eksik planlar en geç ${t('evrak_son')} günü ilgili müdür yardımcısına teslim edilir.`,
        `Sınıf defterlerinde eksik kalan kazanım/konu ve imzalar ${ta('evrak_son')} tarihine kadar tamamlanır.`,
        `Ders kesimine kadar dersler planlandığı şekilde işlenir; öğrenciler ders saatinde sınıfta tutulur, sınavını erken bitiren öğrenci dışarı çıkarılmaz.`]],
      ['Sınıf rehber öğretmenleri', [
        `Öğrencilere özgü karne görüşleri, okunan kitap sayısı ve sosyal etkinlik durumu en geç ${t('gorus_son')} günü e-Okul'a girilir.`,
        `Sınıfın devamsızlıkları e-Okul'dan kontrol edilir; özür belgesi teslim edilmemiş ya da devamsızlık sınırına yaklaşmış öğrencilerin velilerine bilgi verilir.`,
        `Onur belgesi önerileri ${ta('onur_son')} tarihine kadar okul öğrenci ödül ve disiplin kuruluna iletilir. Teşekkür ve takdir belgesi alacak öğrenciler e-Okul listesinden kontrol edilir.`,
        `${don} sınıf rehberlik faaliyet raporu ve sınıf rehberlik dosyası ${ta('gorus_son')} tarihine kadar okul rehberlik servisine teslim edilir.`,
        `Karneler ve belgeler ${t('karne_hazir')} günü hazırlanır, imzalatılıp mühürletilir ve dağıtıma hazır hâle getirilir.`,
        `Karneler ${t('kesim')} günü saat ${s('karne_saat')}${dsEk(S.karne_saat, 'de')} sınıflarda öğrencilere verilir. Sınıf rehber öğretmenleri saat ${s('rehber_saat')}${dsEk(S.rehber_saat, 'de')} okulda bulunur. Dağıtılamayan karneler saat ${s('teslim_saat')}${dsEk(S.teslim_saat, 'de')} müdür yardımcısına teslim edilir.`]],
      ['Kulüp, sosyal etkinlik ve kütüphane', [
        `Kulüp çalışmaları ile sosyal, kültürel, sportif, bilimsel etkinlikler ve toplum hizmeti kayıtları ${ta('gorus_son')} tarihine kadar e-Okul Sosyal Etkinlikler modülüne girilir; kulüp ${don} raporları kulüp dosyasına konur.`,
        `Belirli gün ve haftalara ilişkin raporlar ilgili öğretmenlerce hazırlanıp dosyalanır.`,
        `Kütüphanede ${ta('kutuphane_son')} tarihinden sonra ödünç kitap verilmez; iade edilmeyen kitaplar tespit edilip müdürlüğe bildirilir.`]],
      ['Nöbet ve derslikler', [
        `Nöbetçi öğretmenler ders kesimine kadar nöbet yerlerinde görevlerini sürdürür; boş geçen dersler nöbetçi müdür yardımcısına bildirilir.`,
        `Ders kesimi günü dersliklerde son ders öğretmeni akıllı tahta ve elektrikli cihazların kapatıldığını, pencerelerin kapandığını kontrol eder; derslik temiz ve düzenli bırakılır.`]],
      [bir ? 'Yarıyıl tatili ve 2. dönem' : 'Ders yılı sonu', bir ? [
        `Yarıyıl tatili ${ta('tatil_bas')} – ${ta('tatil_bit')} tarihleri arasındadır. Öğretmenlerin mesleki çalışmaları ${ta('mesleki_bas')} – ${ta('mesleki_bit')} tarihleri arasında yapılacak olup programı ayrıca duyurulacaktır.`,
        `2. dönem ${t('yeni_bas')} günü başlar. 2. dönem başı öğretmenler kurulu toplantısı aynı gün saat ${s('kurul_saat')}${dsEk(S.kurul_saat, 'de')} yapılır.`,
        `Sorumluluk sınavları ${ta('sor_bas')} – ${ta('sor_bit')} tarihleri arasında yapılır; görev belgeleri öğretmenler kurulunda dağıtılır.`,
        `Şubat ayı zümre öğretmenler kurulu toplantıları ${ta('zumre_bas')} tarihinden itibaren yapılır, tutanaklar Atlas Zümre Tutanakları bölümünden hazırlanır.`] : [
        `Mesleki çalışmalar ${ta('mesleki_bas')} – ${ta('mesleki_bit')} tarihleri arasında yapılacak olup programı ayrıca duyurulacaktır. Yıl sonu öğretmenler kurulu bu dönemde yapılır.`,
        `Haziran ayı zümre toplantı tutanakları ve yıl sonu raporları mesleki çalışma bitimine kadar müdürlüğe teslim edilir.`,
        `Sorumluluk sınavları ${ta('sor_bas')} – ${ta('sor_bit')} tarihleri arasında yapılır; görev belgeleri ayrıca dağıtılır.`,
        `Yaz tatili ${ta('tatil_bas')} – ${ta('tatil_bit')} tarihleri arasındadır. Yeni eğitim öğretim yılı ${t('yeni_bas')} günü başlar.`]]];
    let n = 0;
    const takvim = [['Not girişi son gün', `${tGos(T.not_son)} · saat ${S.not_saat}`], ['Mazeret sınavları', `${tGos(T.mazeret_bas)} – ${tGos(T.mazeret_bit)}`], ['Puan çizelgesi kontrolü', `${tGos(T.fis_bas)} – ${tGos(T.fis_bit)}`],
      ['Karne görüşleri, sosyal etkinlik girişi', tGos(T.gorus_son)], ['Dönem sonu evrak teslimi', tGos(T.evrak_son)], ['Ders kesimi, karne', `${tGos(T.kesim)} ${gunAd(T.kesim)} · saat ${S.karne_saat}`],
      [bir ? 'Yarıyıl tatili' : 'Yaz tatili', `${tGos(T.tatil_bas)} – ${tGos(T.tatil_bit)}`], ['Mesleki çalışma', `${tGos(T.mesleki_bas)} – ${tGos(T.mesleki_bit)}`], ['Sorumluluk sınavları', `${tGos(T.sor_bas)} – ${tGos(T.sor_bit)}`], [bir ? '2. dönem başlangıcı' : 'Yeni ders yılı', tGos(T.yeni_bas)]];
    const O = ogretmenler().slice().sort((a, b) => a.ad.localeCompare(b.ad, tr));
    return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Dönem Sonu İş ve İşlemleri</title><style>
@page{size:A4 portrait;margin:14mm 16mm}*{box-sizing:border-box}body{font-family:"Times New Roman",Times,serif;font-size:11pt;color:#000;margin:0;padding:14mm 16mm}@media print{body{padding:0}}
.ust{text-align:center;font-weight:bold;line-height:1.35}.lg{position:absolute;left:0;top:50%;transform:translateY(-50%);height:21mm}.ss{display:flex;justify-content:space-between;margin-top:5mm}h1{text-align:center;font-size:12.5pt;margin:4mm 0 3mm}
h2{font-size:11pt;margin:3.5mm 0 1mm;text-decoration:underline}ol{margin:0;padding-left:7mm}li{margin:.9mm 0;line-height:1.4;text-align:justify;break-inside:avoid}p{line-height:1.45;margin:1.5mm 0;text-align:justify}
table{border-collapse:collapse;width:100%}td,th{border:1px solid #000;padding:1.2mm 2mm;text-align:left}th{text-align:center}.tk{margin-top:3mm;break-inside:avoid}.tk td:first-child{width:62%}.imz{text-align:center;margin:7mm 0 0 auto;width:70mm;break-inside:avoid}
.yeni{page-break-before:always}.tb td{height:7.5mm}.tb thead{display:table-header-group}.tb tr{break-inside:avoid}.c{text-align:center}
</style></head><body><div class="ust" style="position:relative"><img class="lg" src="${LOGO()}" alt="">T.C.<br>ÜMRANİYE KAYMAKAMLIĞI<br>ÜMRANİYE MERKEZ ANADOLU LİSESİ MÜDÜRLÜĞÜ</div>
<div class="ss"><span>Sayı : ……………………</span><span>${tGos(bugun())}</span></div><div>Konu : ${esc(y)} eğitim öğretim yılı ${DON.toLocaleLowerCase(tr)} sonu iş ve işlemleri</div>
<h1>${esc(y)} EĞİTİM ÖĞRETİM YILI ${DON} SONU İŞ VE İŞLEMLERİ</h1>
<p>${esc(y)} eğitim öğretim yılı ${don} sonunda yapılacak iş ve işlemler aşağıda belirtilmiştir. Bütün öğretmenlerimizin belirtilen tarih ve saatlere uyması önemle rica olunur.</p>
${B.map(([ad, M]) => `<h2>${ad}</h2><ol start="${n + 1}">${M.map(m => (n++, `<li>${m}</li>`)).join('')}</ol>`).join('')}
<table class="tk"><tr><th colspan="2">ÖNEMLİ TARİHLER</th></tr>${takvim.map(([a, b]) => `<tr><td>${a}</td><td>${esc(b)}</td></tr>`).join('')}</table>
<div class="imz">${esc(MUDUR)}<br>Okul Müdürü</div>
<section class="yeni"><h1>TEBELLÜĞ LİSTESİ</h1><p>${esc(y)} eğitim öğretim yılı ${don} sonu iş ve işlemleri yazısını okudum, tebellüğ ettim.</p>
<table class="tb"><thead><tr><th style="width:10mm">Sıra</th><th>Adı soyadı</th><th style="width:45mm">Branşı</th><th style="width:28mm">Tarih</th><th style="width:35mm">İmza</th></tr></thead><tbody>
${(O.length ? O : Array.from({ length: 30 }, () => ({ ad: '', brans: '' }))).map((o, i) => `<tr><td class="c">${i + 1}</td><td>${esc(o.ad ? C.baslik(o.ad) : '')}</td><td>${esc(o.brans || '')}</td><td></td><td></td></tr>`).join('')}</tbody></table></section></body></html>`;
  }
  async function dsKaydet() { const V = DS.V[DS.d] || { el: {} }; await yaz(`evrak:donemsonu:${egitimYili()}:${DS.d}`, V); }
  // Geç Kalan Öğrenci Çizelgesi: okulun basılı formunun aynısı (seviye başına bir sayfa, 35 satır, elle doldurulur)
  function gkCiz() {
    const G = EV.gk, sv = [['9', '9. Sınıflar'], ['10', '10. Sınıflar'], ['11', '11. Sınıflar'], ['12', '12. Sınıflar'], ['hepsi', 'Dört seviye (4 sayfa)']];
    kok.innerHTML = bas('Evraklar', 'Geç Kalan Öğrenci Çizelgesi', '<button class="ikincil" data-gkx="bos">Tarihsiz yazdır</button><button class="birincil" data-gkx="yazdir">Yazdır</button>') + evSekmeler() +
      `<div class="kart id-not">Okulun <b>Geç Kalan Öğrenci Çizelgesi</b>. Seviyeyi seçin; tarih girilirse çizelgede yazılı gelir, boş bırakılırsa elle doldurulur. Sınıf, numara, ad ve imza sütunları elle doldurulur.</div>
      <div class="kart"><span class="id-et" style="margin-top:0">Seviye</span><div class="cipler id-sinif">${sv.map(([k, ad]) => `<button class="cip ${G.sev === k ? 'secili' : ''}" data-gksev="${k}">${ad}</button>`).join('')}</div>
        <div class="id-form" style="margin-top:10px"><label>Tarih<input type="date" data-gk="tarih" value="${esc(G.tarih || '')}"></label></div></div>
      <div class="kart" style="background:#fff;padding:0;overflow:hidden"><iframe id="gkOniz" title="Geç kalan öğrenci çizelgesi önizleme" style="width:100%;height:1150px;border:0;background:#fff"></iframe></div>`;
    const fr = kok.querySelector('#gkOniz'); if (fr) fr.srcdoc = gkBelge();
  }
  function gkBelge(bos) {
    const G = EV.gk, bg = new Date(), y = bg.getFullYear(), ey = bg.getMonth() >= 8 ? y : y - 1;
    const t = !bos && G.tarih ? G.tarih.split('-') : null;
    const tarihY = t ? `${t[2]}/${t[1]}/${t[0]}` : `………./………/${y}`;
    const sevler = G.sev === 'hepsi' ? ['9', '10', '11', '12'] : [G.sev];
    const r = Array.from({ length: 35 }, (_, i) => `<tr><td>${i + 1}</td><td></td><td></td><td></td><td></td></tr>`).join('');
    const tek = sv => `<section class="sy"><div class="ust" style="position:relative"><img class="lg" src="${LOGO()}" alt="">${ey}-${ey + 1} EĞİTİM ÖĞRETİM YILI<br>ÜMRANİYE MERKEZ ANADOLU LİSESİ GEÇ KALAN ÖĞRENCİ ÇİZELGESİDİR</div>
      <div class="bas"><h1>${sv}. SINIFLAR</h1><span>TARİH</span></div><div class="tr">${esc(tarihY)}</div>
      <table><tr><th style="width:8%">SIRA</th><th style="width:11%">SINIF</th><th style="width:12.5%">NO</th><th>ADI SOYADI</th><th style="width:20%">İMZASI</th></tr>${r}</table></section>`;
    return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Geç Kalan Öğrenci Çizelgesi</title><style>
@page{size:A4 portrait;margin:12mm 15mm}*{box-sizing:border-box}body{font-family:Calibri,Carlito,"Segoe UI",Arial,sans-serif;color:#000;margin:0;padding:12mm 15mm}@media print{body{padding:0}}
.sy{page-break-after:always}.sy:last-child{page-break-after:auto}.ust{text-align:center;font-size:10.5pt;font-weight:bold;line-height:1.35}.lg{position:absolute;left:0;top:0;height:22mm}
.bas{position:relative;text-align:center;margin:2mm 0 0}.bas h1{font-size:28pt;margin:0;line-height:1.15}.bas span{position:absolute;left:73%;bottom:2.2mm;font-size:12pt;font-weight:bold}
.tr{font-size:12pt;font-weight:bold;margin:1mm 0 .5mm}
table{border-collapse:collapse;width:100%}td,th{border:1px solid #000;font-size:12pt;padding:0 1.5mm;height:6.55mm;vertical-align:middle}th{font-weight:bold;text-align:center;height:8mm}td:first-child{font-weight:bold}
</style></head><body>${sevler.map(tek).join('')}</body></html>`;
  }
  function faBelge(bos) {
    const F = bos ? { ogr: [] } : EV.fa, yil = new Date().getFullYear(), O = F.ogr || [], sayfa = Math.max(1, Math.ceil(O.length / 30));
    const tarihY = F.tarih ? tGos(F.tarih) : '';
    const tek = sn => { const P = O.slice(sn * 30, sn * 30 + 30); let r = '';
      for (let i = 0; i < 30; i++) { const o = P[i]; r += `<tr><td class="c">${sn * 30 + i + 1}</td><td class="c">${o ? esc(o.sinif) : ''}</td><td class="c">${o ? esc(o.no) : ''}</td><td>${o ? esc(o.ad) : ''}</td><td></td></tr>`; }
      return `<section class="sy"><div class="ust" style="position:relative"><img class="lg" src="${LOGO()}" alt="">ÜMRANİYE MERKEZ ANADOLU LİSESİ<br>ÖĞRENCİ FAALİYET GÖREV UYGUNLUK BELGESİ</div>
      <div class="ogt"><table class="t1"><tr><th colspan="2">ÖĞRENCİ GÖREV OLURU TALEP EDEN ÖĞRETMENİN</th></tr><tr><td class="e">ADI SOYADI</td><td>${esc(F.ogretmen || '')}</td></tr><tr><td class="e">BRANŞI</td><td>${esc(F.brans || '')}</td></tr><tr><td class="e">GÖREVİ</td><td>${esc(F.gorev || '')}</td></tr></table>
        <table class="t2"><tr><th>ÖĞRETMEN İMZA</th></tr><tr><td></td></tr></table></div>
      <table class="t3"><tr><th style="width:40%">GÖREVİN/ETKİNLİĞİN ADI</th><th style="width:30%">GÖREVİN TARİHİ</th><th>SAAT ARALIĞI</th></tr><tr><td>${esc(F.etkinlik || '')}</td><td class="c">${esc(tarihY)}</td><td class="c">${esc(F.saat || '')}</td></tr></table>
      <table class="t4"><tr><th rowspan="2" style="width:8%">Sıra</th><th colspan="3">GÖREVLENDİRMEK İSTENEN ÖĞRENCİNİN</th><th rowspan="2" style="width:13%">Katılım Durumu<br>( + veya - )</th></tr>
        <tr><th style="width:10%">Sınıfı</th><th style="width:12%">Numarası</th><th>Adı Soyadı</th></tr>${r}</table>
      <div class="alt">…./…../${yil}<div style="height:3mm"></div>UYGUNDUR<br>${esc(MUDUR)}<br>Okul Müdürü</div></section>`; };
    return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Öğrenci Faaliyet Görev Uygunluk Belgesi</title><style>
@page{size:A4 portrait;margin:10mm 14mm}*{box-sizing:border-box}body{font-family:"Times New Roman",Times,serif;font-size:10.5pt;color:#000;margin:0;padding:10mm 14mm}@media print{body{padding:0}}
.sy{page-break-after:always}.sy:last-child{page-break-after:auto}.ust{text-align:center;font-size:11pt;line-height:1.3;margin-bottom:5mm;padding-top:1.5mm}.lg{position:absolute;left:0;top:0;height:15mm}
table{border-collapse:collapse;width:100%}td,th{border:1px solid #000;padding:.6mm 2mm;font-weight:normal;vertical-align:middle}th{text-align:center}.c{text-align:center}
.ogt{display:flex;gap:0;margin-bottom:4mm}.t1{width:60%}.t1 td{height:6mm}.t1 .e{width:35%}.t2{width:40%;border-left:0}.t2 th{border-left:0}.t2 td{border-left:0;height:18mm}
.t3{margin-bottom:4mm}.t3 td{height:11mm}.t4 td{height:5.3mm;font-size:10pt}.t4 th{font-size:10pt}
.alt{text-align:center;margin-top:3mm;line-height:1.3}
</style></head><body>${Array.from({ length: sayfa }, (_, i) => tek(i)).join('')}</body></html>`;
  }
  function evGirdi(ev) { const d = ev.target.dataset;
    if (d.mc) return mcGirdi(ev);
    if (d.eg) return egGirdi(ev);
    if (d.zc || d.zcten) { const t = ev.target, V = ZC.V; if (d.zcten) { V.ozel = V.ozel || {}; if (t.value === '') delete V.ozel[d.zcten]; else V.ozel[d.zcten] = Math.max(0, +t.value); }
      else V[d.zc] = t.type === 'number' ? Math.max(0, Math.min(d.zc === 'sayi' ? 12 : 600, +t.value || 0)) : t.value; EV.degisti = true;
      if (['sayi', 'ogleSonra', 'dyk'].includes(d.zc)) { zcCiz(); return; } zcOnizle(); return; }
    if (d.ky) { KY.kopya = Math.max(1, Math.min(60, +ev.target.value || 1)); return; }
    if (d.ds) { const V = DS.V[DS.d] = DS.V[DS.d] || { el: {} }; V.el = V.el || {}; const v = ev.target.value.trim(); if (v) V.el[d.ds] = v; else delete V.el[d.ds]; EV.degisti = true;
      if (ev.target.type === 'date') { dsCiz(); return; } const fr = kok.querySelector('#dsOniz'); if (fr) fr.srcdoc = dsBelge(); return; }
    if (d.gk) { EV.gk[d.gk] = ev.target.value; const fr = kok.querySelector('#gkOniz'); if (fr) fr.srcdoc = gkBelge(); return; }
    if (d.fa) { EV.fa[d.fa] = ev.target.value; if (d.fa === 'ogretmen') { const o = ogretmenler().find(x => x.ad === ev.target.value); if (o && !EV.fa.brans) { EV.fa.brans = o.brans; const b = kok.querySelector('[data-fa="brans"]'); if (b) b.value = o.brans; } } const fr = kok.querySelector('#faOniz'); if (fr) fr.srcdoc = faBelge(); return; } if (d.evso) { EV.M.so[d.evso] = ev.target.value; EV.degisti = true; } if (d.evor) { EV.M.okul[d.evor] = ev.target.value; EV.degisti = true; } }
  // Dosya/yapıştırma satırlarından okul rehber öğretmenlerini çıkarır: bir satırda ad + bir ya da birkaç sınıf ("9-A, 9-B", "9/C", "9. sınıflar")
  function evDosyaIsle(R) {
    const S = evSiniflar(), Sset = new Set(S); let n = 0;
    for (const r of R) {
      const satir = r.map(c => String(c == null ? '' : c)).join(' | '), hedef = new Set();
      for (const m of satir.matchAll(/(?:^|[^\d])(9|1[0-2])\s*[-/. ]?\s*\(?([A-JÇ])\)?(?![a-zçğıöşü])/gi)) { const s = m[1] + '-' + m[2].toLocaleUpperCase(tr); if (Sset.has(s)) hedef.add(s); }
      for (const m of satir.matchAll(/(?:^|[^\d])(9|1[0-2])\s*\.?\s*sınıf/gi)) S.filter(s => seviye(s) === m[1]).forEach(s => hedef.add(s));
      if (!hedef.size) continue;
      const ad = r.map(c => String(c == null ? '' : c).trim()).filter(c => c && !/\d/.test(c) && !/sınıf|şube|rehber|öğretmen|danışman/i.test(c) && /\p{L}{2,}\s+\p{L}{2,}/u.test(c)).sort((a, b) => b.length - a.length)[0];
      if (!ad) continue;
      hedef.forEach(s => { EV.M.okul[s] = ad; n++; });
    }
    return n;
  }
  async function evDosya(ev) {
    const t = ev.target; if (!t.dataset || !t.dataset.evdosya || !t.files.length) return;
    try { const R = await dosyaSatirlar(t.files[0]); const n = evDosyaIsle(R); t.value = ''; EV.degisti = EV.degisti || n > 0; evCiz();
      bilgi(n ? `${n} sınıfa okul rehber öğretmeni yazıldı. Kontrol edip Kaydet'e basın.` : 'Dosyada sınıf ve ad eşleşmesi bulunamadı. Satırlarda "Ad Soyad" ve "9-A" gibi sınıflar olmalı.', n ? 'yesil' : 'kirmizi');
    } catch (e) { uyar(e.message || 'Dosya okunamadı.'); }
  }
  function evBelge() {
    const S = evSiniflar();
    const govde = `<table><thead><tr><th style="width:9%">S.No</th><th style="width:13%">Sınıf</th><th>Sınıf Rehber Öğretmeni</th><th>Okul Rehber Öğretmeni</th></tr></thead><tbody>
      ${S.map((s, i) => `<tr><td>${i + 1}</td><td><b>${esc(s)}</b></td><td>${esc(evSR(s))}</td><td>${esc(evOR(s))}</td></tr>`).join('')}</tbody></table>
      <div class="imza"><div>${esc(MUDUR)}<br><small>Okul Müdürü</small></div></div>`;
    return belgeKabuk('Sınıf Rehberlik Listesi', govde, false, esc(`${EV.M.yil} Eğitim Öğretim Yılı · Sınıf ve Okul Rehber Öğretmenleri`));
  }
  async function evTik(ev) {
    const b = ev.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.mcx) return mcTik(d.mcx);
    if (d.egx || d.egsec || d.eggor || d.eghafta != null || d.egpsil != null) return egTik(b);
    if (d.evsek) { if ((EV.sek === 'rehber' || EV.sek === 'egzersiz') && EV.degisti && !await onayla('Kaydedilmemiş değişiklikler var. Yine de geçilsin mi?')) return; EV.sek = d.evsek; evCiz(); return; }
    if (d.izsinif != null) { EV.izSinif = d.izsinif; EV.izNo = ''; izCiz(); return; }
    if (d.izno) { EV.izNo = d.izno; izCiz(); return; }
    if (d.zcb) { ZC.V.boyut = d.zcb; EV.degisti = true; zcCiz(); return; }
    if (d.zcx === 'yazdir') { C.belgeOnizle(zcBelge(), 'Ders zaman çizelgesi', ZC.V.boyut === 'a5'); return; }
    if (d.zcx === 'sifirla') { if (!await onayla('Bütün değerler varsayılana dönsün mü?')) return; ZC.V = ZC_VAR(); EV.degisti = true; zcCiz(); return; }
    if (d.zcx === 'kaydet') { try { await yaz(`evrak:zaman:${egitimYili()}`, ZC.V); EV.degisti = false; bilgi('Kaydedildi.', 'yesil'); } catch (e) { bilgi('Kaydedilemedi: ' + C.hataYaz(e), 'kirmizi'); } return; }
    if (d.kyx === 'yazdir') { C.belgeOnizle(kyBelge(KY.kopya), 'Öğrenci kayıt dosyası', false); return; }
    if (d.dsd) { DS.d = d.dsd; dsCiz(); return; }
    if (d.dsx === 'yazdir') { C.belgeOnizle(dsBelge(), 'Dönem sonu iş ve işlemleri', false); return; }
    if (d.dsx === 'sifirla') { if (!await onayla('Bütün tarih ve saatler önerilen değerlere dönsün mü?')) return; DS.V[DS.d] = { el: {} }; EV.degisti = true; dsCiz(); return; }
    if (d.dsx === 'kaydet') { try { await dsKaydet(); EV.degisti = false; bilgi('Kaydedildi.', 'yesil'); } catch (e) { bilgi('Kaydedilemedi: ' + C.hataYaz(e), 'kirmizi'); } return; }
    if (d.gksev) { EV.gk.sev = d.gksev; gkCiz(); return; }
    if (d.gkx === 'bos') { C.belgeOnizle(gkBelge(true), 'Geç Kalan Öğrenci Çizelgesi', false); return; }
    if (d.gkx === 'yazdir') { C.belgeOnizle(gkBelge(), 'Geç Kalan Öğrenci Çizelgesi', false); return; }
    if (d.fasinif) { EV.fa.sinif = d.fasinif; faCiz(); return; }
    if (d.faekle) { const o = OGR.find(x => x.sinif === EV.fa.sinif && String(x.no) === String(d.faekle)); if (!o) return; const i = EV.fa.ogr.findIndex(x => x.sinif === o.sinif && String(x.no) === String(o.no)); if (i >= 0) EV.fa.ogr.splice(i, 1); else EV.fa.ogr.push({ sinif: o.sinif, no: o.no, ad: o.ad }); faCiz(); return; }
    if (d.facikar != null) { EV.fa.ogr.splice(+d.facikar, 1); faCiz(); return; }
    if (d.fax === 'temizle') { if (!await onayla('Formdaki bilgiler ve seçilen öğrenciler silinsin mi?')) return; EV.fa = { ogretmen: '', brans: '', gorev: '', etkinlik: '', tarih: '', saat: '', sinif: '', ogr: [] }; faCiz(); return; }
    if (d.fax === 'bos') { C.belgeOnizle(faBelge(true), 'Faaliyetli Öğrenci Belgesi', false); return; }
    if (d.fax === 'yazdir') { C.belgeOnizle(faBelge(), 'Faaliyetli Öğrenci Belgesi', false); return; }
    if (d.izx === 'bos') { C.belgeOnizle(izBelge(true), 'İzin Belgesi', false); return; }
    if (d.izx === 'yazdir') { C.belgeOnizle(izBelge(), 'İzin Belgesi', false); return; }
    if (d.evuyg) { const v = d.evuyg, ad = (kok.querySelector(`[data-evsv="${v}"]`) || {}).value || ''; if (!ad.trim()) { uyar('Önce adı yazın.'); return; }
      evSiniflar().filter(s => seviye(s) === v).forEach(s => { EV.M.okul[s] = ad.trim(); }); EV.degisti = true; evCiz(); bilgi(`${v}. sınıfların okul rehber öğretmeni: ${ad.trim()}. Kaydet'e basın.`, 'yesil'); return; }
    if (d.evx === 'dosya') { kok.querySelector('#evDosya').click(); return; }
    if (d.evx === 'kaydet') { try { await yaz('evrak:rehber', EV.M); EV.degisti = false; bilgi('Kaydedildi.', 'yesil'); } catch (e) { bilgi('Kaydedilemedi: ' + C.hataYaz(e), 'kirmizi'); } return; }
    if (d.evx === 'excel') { indir('Sinif_Rehberlik_Listesi_' + EV.M.yil, [['Sınıf', 'Sınıf Rehber Öğretmeni', 'Okul Rehber Öğretmeni'], ...evSiniflar().map(s => [s, evSR(s), evOR(s)])]); return; }
    if (d.evx === 'yazdir') { belgeGoster(evBelge(), 'Sınıf Rehberlik Listesi', false); return; }
  }

  // ---------------------------------------------------------------- 16 Aralık 2026: Ders Denetimi (okul müdürü ders gözlem ve denetim formu, denetim takvimi)
  // Form, okulun "Öğretmen Ders Denetimi Kılavuz, Form ve Duyuru (Revize 3)" belgesindendir. Veri: umal_idari 'denetim:<yıl>' → { D: [denetimler], T: takvim }
  // Takvim: zümre zümre, günde N öğretmen; saat ve sınıf ders programından; habersiz işaretli satırlar panoya asılan çıktıda yazılmaz.
  const DN_B = ['Ünitelendirilmiş yıllık plan', 'Günlük ders planı / ders işleme planı', 'Ders defteri / sınıf defteri (e-Okul kayıtları dahil)', 'e-Okul not ve devamsızlık kayıtları', 'Ders programı, nöbet çizelgesi ve nöbet defteri',
    'Sınav belgeleri (belirtke tablosu, cevap anahtarı, puanlama ölçeği, sınav analizi)', 'Performans/proje görevleri ve rubrikler', 'Öğrenci ürün dosyaları, çalışma kâğıtları, ödev ve defter kontrolleri', 'Zümre toplantısı tutanakları ve kararların uygulanması',
    'Ders materyalleri ve dijital içerikler (EBA, akıllı tahta vb.)', 'Destekleme ve yetiştirme kursu / telafi planları ve yoklamaları', 'BEP ve kaynaştırma öğrencilerine ilişkin belgeler', 'Sınıf rehber öğretmeni belgeleri', 'Kulüp, komisyon ve diğer görev belgeleri', 'Hizmet içi eğitim ve gelişim belgeleri'];
  const DN_C = [['Planlama ve Hazırlık', ['Ders, yıllık plandaki yerine uygun ilerlemekte ve günlük plandaki akışla uyumlu yürütülmektedir', 'Ders, öğretim programındaki öğrenme çıktılarına (kazanımlara) uygun yürütülmektedir', 'Ders materyalleri ve araç-gereçler önceden hazırlanmış, derste hazır kullanılmıştır', 'Ders, önceki derslerle ve zümre ortak planıyla süreklilik göstermektedir']],
    ['Öğretim Süreci', ['Derse etkili giriş yapılmış, önceki öğrenmelerle bağ kurulmuştur', 'Dersin amacı ve öğrenme çıktısı öğrencilerle paylaşılmıştır', 'Konu anlatımı doğru, açık ve öğrenci düzeyine uygundur', 'Yöntem ve teknikler çeşitli, konuya uygun ve öğrenci merkezlidir', 'Alan becerileri, kavramsal beceriler ve okuryazarlık becerileri derste işe koşulmuştur', 'Bilgiler günlük yaşamla ilişkilendirilmiş, üst düzey düşünme desteklenmiştir', 'Ders zamanı verimli kullanılmış, ders özet / kapanışla tamamlanmıştır']],
    ['Sınıf Yönetimi ve İletişim', ['Fiziksel ortam ve oturma düzeni öğrenmeye uygundur', 'Öğrencilerin katılımı sağlanmış, söz hakkı dengeli dağıtılmıştır', 'Öğretmen-öğrenci iletişimi saygılı, olumlu ve destekleyicidir', 'Olumsuz davranışlar etkili ve yapıcı biçimde yönetilmiştir', 'Beden dili, ses tonu ve hitap uygundur', 'Farklı öğrenme ihtiyaçlarına (kaynaştırma/BEP, hız, ilgi) göre farklılaştırma yapılmıştır']],
    ['Ölçme ve Değerlendirme', ['Ders sürecinde soru-cevap ve yoklama etkinlikleri kullanılmıştır', 'Öğrencilere anlık ve yapıcı geri bildirim verilmiştir', 'Öğrenme kanıtı toplanmış (etkinlik, soru, çıkış kartı vb.) ve ders akışı buna göre düzenlenmiştir', 'Ödev ve çalışmalar planlı verilmekte, izlenmekte ve geri bildirimle desteklenmektedir']],
    ['Öğretmen Tutumu ve Teknoloji Kullanımı', ['Derse zamanında girilmiş ve çıkılmış, ders süresi tam kullanılmıştır', 'Kılık-kıyafet ve davranışlar mevzuata ve öğretmenlik meslek etiğine uygundur', 'Akıllı tahta, EBA ve dijital kaynaklar amaca uygun kullanılmıştır', 'Değerler eğitimi ve eğilimler derse yansıtılmıştır']]]
    .map(([ad, L], i) => [ad, L.map((m, j) => [`${i + 1}.${j + 1}`, m])]);
  const DN_TUR = ['Planlı', 'Ön bilgilendirmeli', 'Habersiz', 'Takip', 'İsteğe bağlı'];
  const DN_GUN = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  const DN = { M: null, ekran: 'liste', r: null, degisti: false, don: null, sec: null, surukle: null };
  const dnAnahtar = () => 'denetim:' + egitimYili();
  const dnDonem = t => { const m = +String(t || bugun()).slice(5, 7); return m >= 8 || m === 1 ? 1 : 2; };
  const dnTarih = t => t ? `${t.slice(8, 10)}.${t.slice(5, 7)}.${t.slice(0, 4)}` : '';
  const dnGunAd = t => DN_GUN[new Date(t + 'T12:00').getDay()];
  const dnGunEk = (t, n) => { const d = new Date(t + 'T12:00'); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const dnZil = s => { const z = (((PRG && PRG.zil) || {}).normal || [])[s - 1]; return z ? `${z.bas} – ${z.bit}` : ''; };
  const dnYuzde = x => x == null ? '' : '%' + (Math.round(x * 10) / 10).toLocaleString(tr);
  const dnDuzey = x => x == null ? '' : x >= 85 ? 'Çok iyi' : x >= 70 ? 'İyi' : x >= 50 ? 'Orta' : 'Yetersiz';
  const dnRenk = d => ({ 'Çok iyi': '#3ef08a', 'İyi': '#6cc9ff', 'Orta': '#ffcf5a', 'Yetersiz': '#ff6b6b' }[d] || 'var(--soluk)');
  function dnHesap(r) {
    const C_ = (r && r.C) || {}, A = DN_C.map(([ad, L]) => { let n = 0, al = 0; for (const [no] of L) { const v = +C_[no]; if (v >= 1 && v <= 4) { n++; al += v; } } return { ad, say: L.length, n, al, az: n * 4 }; });
    const n = A.reduce((s, a) => s + a.n, 0), al = A.reduce((s, a) => s + a.al, 0), az = n * 4, y = az ? al / az * 100 : null;
    const bir = Object.values(C_).some(v => +v === 1), duzey = dnDuzey(y);
    return { A, n, al, az, y, duzey, bir, takipGerek: bir || duzey === 'Orta' || duzey === 'Yetersiz' };
  }
  const dnBransi = ad => { const o = ogretmenler().find(x => x.ad === ad); return o ? zmBrans(o.brans) : ''; };
  function dnDersleri(o, t) {
    const g = (new Date(t + 'T12:00').getDay() + 6) % 7, M = new Map();
    if (g > 4) return [];
    for (const [s, H] of Object.entries((PRG && PRG.siniflar) || {})) for (const [k, h] of Object.entries(H || {})) {
      const [gg, sa] = k.split('-').map(Number); if (gg !== g || !sa || !h || !h.ders || !(h.ogretmen || []).includes(o) || /rehberlik|sosyal etkinlik/i.test(h.ders)) continue;
      if (!M.has(sa)) M.set(sa, { saat: sa, sinif: s, ders: h.ders }); }
    return [...M.values()].sort((a, b) => a.saat - b.saat);
  }
  const dnYeni = (x = {}) => Object.assign({ id: '', yil: egitimYili(), ogr: '', brans: '', sinif: '', ders: '', konu: '', tarih: bugun(), saat: '', sure: '', tur: 'Planlı', ongorusme: '', yapan: MUDUR, unvan: 'Okul Müdürü', mevcut: '', bulunan: '',
    B: {}, Ba: {}, Beksik: '', Bnot: '', C: {}, N: {}, guclu: '', gelisim: '', oneri: '', ozdeg: false, gorus: '', kabul: '', gorTarih: '', gorSure: '', gorKarar: '', takip: '', takipTarih: '' }, x);
  const dnTakipBekler = r => r.takip === 'e' && !(DN.M.D || []).some(x => x !== r && x.ogr === r.ogr && x.tur === 'Takip' && x.tarih > r.tarih);
  async function denetim() {
    dnStil();
    if (!DN.M) { kok.innerHTML = bas('Ders Denetimi') + '<div class="soluk">Yükleniyor…</div>';
      try { DN.M = (await oku(dnAnahtar())) || {}; DN.taban = JSON.parse(JSON.stringify(DN.M)); } catch (e) { kok.innerHTML = bas('Ders Denetimi') + `<div class="kart">${kurulumHata(e)}</div>`; return; } }
    DN.M.D = DN.M.D || []; DN.M.T = DN.M.T || {}; if (!DN.don) DN.don = dnDonem();
    dnCiz();
  }
  function dnCiz() { if (rkCiz()) return; if (DN.ekran === 'form' && DN.r) return dnFormCiz(); if (DN.ekran === 'takvim') return dnTakvimCiz(); return dnListeCiz(); }
  function dnListeCiz() {
    const D = DN.M.D.filter(r => dnDonem(r.tarih) === DN.don).sort((a, b) => (b.tarih || '').localeCompare(a.tarih || ''));
    const H = D.map(r => dnHesap(r)), Y = H.filter(h => h.y != null), ogrS = ogretmenler().length, den = new Set(D.map(r => r.ogr));
    const ort = Y.length ? Y.reduce((s, h) => s + h.y, 0) / Y.length : null;
    kok.innerHTML = bas('Ders Denetimi', `Okul müdürü ders gözlem ve denetim formu · ${esc(egitimYili())} · yalnız idare görür`, `<button class="birincil" data-dnx="yeni">+ Yeni denetim</button><button class="ikincil" data-dnx="takvim">Denetim takvimi</button>`) + rkSekme('liste') +
      `<div class="kart"><div class="id-satir dg-es" style="margin-bottom:10px">${[1, 2].map(d => `<button class="cip${DN.don === d ? ' secili' : ''}" data-dndon="${d}">${d}. dönem</button>`).join('')}<span style="flex:1"></span>
        <button class="ikincil" data-dnx="bos">Boş form yazdır</button><button class="ikincil" data-dnx="oz">Öz değerlendirme formu (C bölümü)</button><button class="ikincil" data-dnx="rapor">Dönem raporu</button><button class="ikincil" data-dnx="kilavuz">Kılavuz</button></div>
        <div class="id-say"><div><b>${den.size}${ogrS ? ' / ' + ogrS : ''}</b><span>öğretmen denetlendi</span></div><div><b>${ort == null ? '—' : dnYuzde(ort)}</b><span>okul ortalaması</span></div>
          <div><b>${D.filter(dnTakipBekler).length}</b><span>takip denetimi bekliyor</span></div><div><b>${D.filter(r => !r.gorTarih).length}</b><span>geri bildirim görüşmesi girilmedi</span></div></div>
        ${D.length ? `<div class="id-kaydir"><table class="ds-tablo"><tr><th>Tarih</th><th>Öğretmen</th><th>Branş</th><th>Sınıf · ders</th><th>Tür</th><th>Puan</th><th>Düzey</th><th>Takip</th><th>Görüşme</th></tr>
          ${D.map((r, i) => { const h = H[i]; return `<tr class="dn-sat" data-dnac="${esc(r.id)}"><td>${dnTarih(r.tarih)}</td><td><b>${esc(r.ogr)}</b></td><td>${esc(r.brans)}</td><td>${esc([r.sinif, r.ders].filter(Boolean).join(' · '))}</td><td>${esc(r.tur)}</td>
            <td>${h.y == null ? '—' : dnYuzde(h.y)}</td><td><span class="dn-duz" style="--r:${dnRenk(h.duzey)}">${esc(h.duzey || '—')}</span></td><td>${r.takip === 'e' ? (dnTakipBekler(r) ? dnTarih(r.takipTarih) || 'evet' : 'yapıldı') : '—'}</td><td>${r.gorTarih ? dnTarih(r.gorTarih) : '<span class="soluk">girilmedi</span>'}</td></tr>`; }).join('')}</table></div>`
          : '<div class="soluk">Bu dönemde denetim kaydı yok. "+ Yeni denetim" ya da "Denetim takvimi" ile başlayın.</div>'}<div id="idBilgi" class="id-bilgi"></div></div>`;
  }
  const dnSeg = (ad, k, sec, L) => `<span class="dn-seg">${L.map(([v, y]) => `<button type="button" data-${ad}="${esc(k)}" data-v="${v}" class="${String(sec) === String(v) ? 'secili' : ''}">${y}</button>`).join('')}</span>`;
  const dnIn = (f, et, v, tip = 'text', ek = '') => `<label>${et}<input type="${tip}" data-dnf="${f}" value="${esc(v ?? '')}" ${ek}></label>`;
  function dnPuanHtml(r) {
    const h = dnHesap(r);
    return `<h3>D. Puan tablosu</h3><table class="dn-pt"><tr><th>Alan</th><th>Puan</th></tr>${h.A.map((a, i) => `<tr><td>${i + 1}. ${esc(a.ad)}</td><td>${a.n ? `${a.al}/${a.az}` : '—'}${a.n < a.say ? ` <span class="soluk">(${a.say - a.n} boş/–)</span>` : ''}</td></tr>`).join('')}
      <tr><td><b>Toplam</b></td><td><b>${h.n ? `${h.al}/${h.az}` : '—'}</b></td></tr></table><div style="margin-top:8px;font-size:20px;font-weight:800;color:${dnRenk(h.duzey)}">${h.y == null ? '—' : dnYuzde(h.y) + ' · ' + h.duzey}</div>
      <div class="soluk kucuk" style="margin-top:4px">${h.n}/25 ölçüt puanlandı.</div>${h.takipGerek ? `<div class="id-uyari" style="margin-top:8px">${h.bir ? '1 puan verilen ölçüt var' : 'Genel düzey ' + h.duzey}: gelişim hedefi ve takip denetimi tarihi (H bölümü) girilmeli.</div>` : ''}`;
  }
  function dnFormCiz() {
    const r = DN.r, O = ogretmenler(), zil = (((PRG && PRG.zil) || {}).normal || []), ns = Math.max(zil.length, 8);
    kok.innerHTML = bas(r.id ? 'Ders denetimi · ' + r.ogr : 'Yeni ders denetimi', 'Öğretmen ders gözlem ve denetim formu', `<button class="birincil" data-dnx="kaydet">Kaydet</button><button class="ikincil" data-dnx="yazdir">Formu yazdır (2 nüsha)</button><button class="ikincil" data-dnx="ozbu">Öz değerlendirme formu</button>${r.id ? '<button class="bag" style="color:var(--kirmizi)" data-dnx="sil">Sil</button>' : ''}<button class="ikincil" data-dnx="liste">Listeye dön</button>`) +
      `<div class="dn-iz"><div>
      <div class="kart"><h3 class="dn-h">A. Genel bilgiler</h3><div class="id-form">
        ${dnIn('ogr', 'Öğretmenin adı soyadı', r.ogr, 'text', 'list="dnOgrL" autocomplete="off"')}<datalist id="dnOgrL">${O.map(o => `<option value="${esc(o.ad)}">`).join('')}</datalist>
        ${dnIn('brans', 'Branşı', r.brans)}${dnIn('tarih', 'Tarih', r.tarih, 'date')}
        <label>Ders saati<select data-dnf="saat"><option value="">—</option>${Array.from({ length: ns }, (_, i) => `<option value="${i + 1}" ${+r.saat === i + 1 ? 'selected' : ''}>${i + 1}. ders${dnZil(i + 1) ? ' (' + dnZil(i + 1) + ')' : ''}</option>`).join('')}</select></label>
        ${dnIn('sinif', 'Sınıf / şube', r.sinif, 'text', 'list="dnSinL"')}<datalist id="dnSinL">${siniflar().map(s => `<option value="${esc(s)}">`).join('')}</datalist>
        ${dnIn('ders', 'Dersin adı', r.ders)}${dnIn('konu', 'Konu / öğrenme çıktısı', r.konu)}
        <label>Denetim türü<select data-dnf="tur">${DN_TUR.map(t => `<option ${r.tur === t ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        ${dnIn('sure', 'Gözlem süresi (dakika)', r.sure, 'number', 'min="0" max="200"')}
        <label>Ön görüşme<select data-dnf="ongorusme"><option value="">—</option>${['Yapıldı', 'Yapılmadı'].map(t => `<option ${r.ongorusme === t ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        ${dnIn('mevcut', 'Sınıf mevcudu', r.mevcut, 'number', 'min="0"')}${dnIn('bulunan', 'Derste bulunan', r.bulunan, 'number', 'min="0"')}${dnIn('yapan', 'Denetimi yapan', r.yapan)}${dnIn('unvan', 'Unvanı', r.unvan)}</div>
        <div class="soluk kucuk" id="dnPrgNot" style="margin-top:8px">${dnPrgNot(r)}</div></div>
      <div class="kart"><h3 class="dn-h">B. Denetime esas belgelerin incelenmesi <span class="soluk kucuk">(puana dahil değil)</span></h3><table class="dn-t">${DN_B.map((b, i) => { const k = 'B' + (i + 1); return `<tr><td class="soluk">${k}</td><td>${esc(b)}</td><td>${dnSeg('dnb', k, r.B[k], [['u', 'Uygun'], ['e', 'Eksik'], ['i', 'İlgili değil']])}</td><td><input data-dnba="${k}" value="${esc(r.Ba[k] || '')}" placeholder="Açıklama"></td></tr>`; }).join('')}</table>
        <div class="id-form" style="margin-top:8px"><label class="genis">Eksik / güncel olmayan belgeler ve tamamlama için verilen süre<textarea rows="2" data-dnf="Beksik">${esc(r.Beksik)}</textarea></label><label class="genis">Belge incelemesine ilişkin genel not<textarea rows="2" data-dnf="Bnot">${esc(r.Bnot)}</textarea></label></div></div>
      <div class="kart"><h3 class="dn-h">C. Değerlendirme</h3><div class="soluk kucuk">4 Çok iyi · 3 İyi · 2 Orta · 1 Yetersiz · – Gözlenemedi (hesaba katılmaz). Her ölçüt için gözlenen somut kanıtı not edin.</div>
        ${DN_C.map(([ad, L], i) => `<div class="dn-alan">${i + 1}. ${esc(ad)}</div><table class="dn-t">${L.map(([no, m]) => `<tr><td class="soluk">${no}</td><td>${esc(m)}</td><td>${dnSeg('dnc', no, r.C[no], [[4, '4'], [3, '3'], [2, '2'], [1, '1'], ['g', '–']])}</td><td><input data-dnn="${no}" value="${esc(r.N[no] || '')}" placeholder="Gözlem notu (kanıt)"></td></tr>`).join('')}</table>`).join('')}</div>
      <div class="kart"><h3 class="dn-h">E. Gözlem notları</h3><div class="id-form"><label class="genis">Dersin güçlü yönleri<textarea rows="3" data-dnf="guclu">${esc(r.guclu)}</textarea></label><label class="genis">Gelişime açık yönler<textarea rows="3" data-dnf="gelisim">${esc(r.gelisim)}</textarea></label><label class="genis">Öneriler / gelişim hedefleri ve takip tarihi<textarea rows="3" data-dnf="oneri">${esc(r.oneri)}</textarea></label></div></div>
      <div class="kart"><h3 class="dn-h">F. Öğretmenin görüşü</h3><button type="button" class="id-tik${r.ozdeg ? ' secili' : ''}" data-dnx="ozdeg"><i></i>Öz değerlendirmemi yaptım ve görüşmeye getirdim.</button>
        <div class="id-form"><label class="genis">Öğretmenin görüşü<textarea rows="3" data-dnf="gorus">${esc(r.gorus)}</textarea></label></div><div style="margin-top:8px">${dnSeg('dnk', 'kabul', r.kabul, [['k', 'Değerlendirmeyi kabul ediyorum'], ['r', 'Değerlendirmeye katılmıyorum']])}</div></div>
      <div class="kart"><h3 class="dn-h">G. Geri bildirim görüşmesi</h3><div class="soluk kucuk">Gözlemden sonra en geç 5 iş günü içinde, bireysel ve özel bir ortamda.</div><div class="id-form">${dnIn('gorTarih', 'Görüşme tarihi', r.gorTarih, 'date')}${dnIn('gorSure', 'Süre (dakika)', r.gorSure, 'number', 'min="0"')}<label class="genis">Görüşmede birlikte varılan kararlar<textarea rows="3" data-dnf="gorKarar">${esc(r.gorKarar)}</textarea></label></div></div>
      <div class="kart"><h3 class="dn-h">H. Sonuç ve takip</h3><div class="id-satir">Takip denetimi gerekli mi? ${dnSeg('dnk', 'takip', r.takip, [['e', 'Evet'], ['h', 'Hayır']])}<label style="display:flex;gap:6px;align-items:center">Planlanan tarih <input type="date" data-dnf="takipTarih" value="${esc(r.takipTarih)}"></label></div><div id="idBilgi" class="id-bilgi"></div></div>
      </div><div class="dn-yan" id="dnPuan">${dnPuanHtml(r)}</div></div>`;
  }
  function dnPrgNot(r) {
    if (!r.ogr || !r.tarih) return 'Öğretmeni ve tarihi seçince o günkü dersleri ders programından gösterilir.';
    const L = dnDersleri(r.ogr, r.tarih);
    return L.length ? `${dnGunAd(r.tarih)} günü dersleri (seçmek için dokunun): ` + L.map(x => `<button type="button" class="cip mini" data-dnsaat="${x.saat}">${x.saat}. ders · ${esc(x.sinif)} · ${esc(x.ders)}</button>`).join(' ') : `${esc(dnGunAd(r.tarih))} günü ders programında dersi görünmüyor.`;
  }
  function dnProgDoldur(r) {
    const x = dnDersleri(r.ogr, r.tarih).find(z => z.saat === +r.saat); if (!x) return;
    r.sinif = x.sinif; r.ders = x.ders; r.mevcut = String(OGR.filter(o => o.sinif === x.sinif).length || r.mevcut || '');
    for (const f of ['sinif', 'ders', 'mevcut']) { const el = kok.querySelector(`[data-dnf="${f}"]`); if (el) el.value = r[f]; }
  }
  function dnGirdi(ev) {
    if (rkGirdi(ev)) return;
    const t = ev.target, d = t.dataset || {}, r = DN.r;
    if (DN.ekran === 'takvim') { const T = DN.M.T;
      if (d.dnt) { T[d.dnt] = t.type === 'number' ? Math.max(1, Math.min(6, +t.value || 2)) : t.value; DN.degisti = true; }
      if (d.dnsl != null) { const p = T.plan[+d.dnsl], [sa, s, ...ds] = t.value.split('|'); if (p) { p.saat = +sa; p.sinif = s; p.ders = ds.join('|'); DN.degisti = true; } }
      return; }
    if (!r) return;
    if (d.dnf) { r[d.dnf] = t.value; DN.degisti = true;
      if (d.dnf === 'ogr' && ogretmenler().some(o => o.ad === t.value)) { r.brans = dnBransi(t.value); const b = kok.querySelector('[data-dnf="brans"]'); if (b) b.value = r.brans; }
      if (['ogr', 'tarih', 'saat'].includes(d.dnf)) { dnProgDoldur(r); const n = kok.querySelector('#dnPrgNot'); if (n) n.innerHTML = dnPrgNot(r); } }
    if (d.dnn) { r.N[d.dnn] = t.value; DN.degisti = true; }
    if (d.dnba) { r.Ba[d.dnba] = t.value; DN.degisti = true; }
  }
  const dnSecGoster = (ad, k, v) => kok.querySelectorAll(`[data-${ad}="${k}"]`).forEach(b => b.classList.toggle('secili', b.dataset.v === String(v)));
  function dnBirlestir(B, L, U) {
    const J = v => JSON.stringify(v === undefined ? null : v), DZ = ['D', 'R', 'K', 'SR'];
    for (const k of new Set([...Object.keys(U), ...Object.keys(B)])) {
      if (DZ.includes(k)) continue;
      if (k === 'T') { if (!(DN.ekran === 'takvim' && J(L.T) !== J(B.T)) && U.T) L.T = U.T; continue; }
      if (J(L[k]) === J(B[k])) { if (k in U) L[k] = U[k]; else delete L[k]; } }
    for (const k of DZ) { const b = new Map((B[k] || []).map(x => [x.id, x])), u = new Map((U[k] || []).map(x => [x.id, x])), l = new Map((L[k] || []).map(x => [x.id, x])), S = [];
      for (const x of (L[k] || [])) { const o = b.get(x.id); if (!o || J(o) !== J(x)) S.push(x); else if (u.has(x.id)) S.push(u.get(x.id)); }
      for (const x of (U[k] || [])) if (!l.has(x.id) && !b.has(x.id)) S.push(x);
      if (S.length || L[k] || U[k]) L[k] = S; }
  }
  async function dnKaydet() {
    try { let bir = false;
      try { const U = (await oku(dnAnahtar())) || {}; if (DN.taban && JSON.stringify(U) !== JSON.stringify(DN.taban)) { dnBirlestir(DN.taban, DN.M, U); bir = true; } } catch (e) {}
      await yaz(dnAnahtar(), DN.M); DN.taban = JSON.parse(JSON.stringify(DN.M)); DN.degisti = false;
      if (bir) setTimeout(() => bilgi('Bu arada başka bir cihazdan yapılan kayıtlar korundu ve birleştirildi.', 'yesil'), 0); return true; } catch (e) { bilgi('Kaydedilemedi: ' + C.hataYaz(e), 'kirmizi'); uyar('Kaydedilemedi: ' + C.hataYaz(e)); return false; }
  }
  async function dnTik(ev) {
    if (await rkTik(ev)) return;
    const b = ev.target.closest('button, tr[data-dnac]'); if (!b) return; const d = b.dataset, r = DN.r;
    if (d.dnac) { const x = DN.M.D.find(z => z.id === d.dnac); if (x) { DN.r = JSON.parse(JSON.stringify(dnYeni(x))); DN.ekran = 'form'; DN.degisti = false; dnCiz(); window.scrollTo(0, 0); } return; }
    if (d.dndon) { DN.don = +d.dndon; dnCiz(); return; }
    if (d.dnb && r) { r.B[d.dnb] = r.B[d.dnb] === d.v ? '' : d.v; dnSecGoster('dnb', d.dnb, r.B[d.dnb]); DN.degisti = true; return; }
    if (d.dnc && r) { const v = d.v === 'g' ? 'g' : +d.v; r.C[d.dnc] = r.C[d.dnc] === v ? '' : v; dnSecGoster('dnc', d.dnc, r.C[d.dnc]); kok.querySelector('#dnPuan').innerHTML = dnPuanHtml(r); DN.degisti = true; return; }
    if (d.dnk && r) { r[d.dnk] = r[d.dnk] === d.v ? '' : d.v; dnSecGoster('dnk', d.dnk, r[d.dnk]); DN.degisti = true; return; }
    if (d.dnsaat && r) { r.saat = d.dnsaat; const s = kok.querySelector('[data-dnf="saat"]'); if (s) s.value = r.saat; dnProgDoldur(r); DN.degisti = true; return; }
    if (d.dnzh) { const T = DN.M.T, H = T.haric = T.haric || []; const i = H.indexOf(d.dnzh); if (i < 0) H.push(d.dnzh); else H.splice(i, 1); DN.degisti = true; dnTakvimCiz(); return; }
    if (d.dnmk != null) { const T = DN.M.T; T.muaf.splice(+d.dnmk, 1); DN.degisti = true; dnTakvimCiz(); return; }
    if (d.dnss) { const T = DN.M.T, H = T.saatKapali = T.saatKapali || [], n = +d.dnss, i = H.indexOf(n); if (i < 0) H.push(n); else H.splice(i, 1); DN.degisti = true; dnTakvimCiz(); return; }
    if (d.dnzk) { const T = DN.M.T; T.kapali = (T.kapali || []).filter(x => x !== d.dnzk); DN.degisti = true; dnTakvimCiz(); return; }
    if (d.dnsw != null) return dnTakas(+d.dnsw);
    if (d.dndz) { const T = DN.M.T, H = T.duzeyKapali = T.duzeyKapali || [], i = H.indexOf(d.dndz); if (i < 0) H.push(d.dndz); else H.splice(i, 1); DN.degisti = true; dnTakvimCiz(); return; }
    if (d.dndh != null) { (DN.M.T.dHaric || []).splice(+d.dndh, 1); DN.degisti = true; dnTakvimCiz(); return; }
    if (d.dns != null) { const p = DN.M.T.plan[+d.dns]; if (p) { if (p.s) delete p.s; else p.s = true; DN.degisti = true; dnTakvimCiz(); } return; }
    if (d.dnh != null) { const p = DN.M.T.plan[+d.dnh]; if (p) { p.h = !p.h; DN.degisti = true; dnTakvimCiz(); } return; }
    if (d.dnbas != null) { const p = DN.M.T.plan[+d.dnbas]; if (!p) return; if (DN.degisti && !await dnKaydet()) return;
      DN.r = dnYeni({ ogr: p.o, brans: dnBransi(p.o) || p.z, tarih: p.t, saat: String(p.saat || ''), sinif: p.sinif || '', ders: p.ders || '', tur: p.h ? 'Habersiz' : 'Planlı', tk: `${p.t}|${p.o}`, mevcut: String(OGR.filter(o => o.sinif === p.sinif).length || '') });
      DN.ekran = 'form'; DN.degisti = true; dnCiz(); window.scrollTo(0, 0); return; }
    const x = d.dnx; if (!x) return;
    if (x === 'yeni') { if (DN.degisti && DN.ekran === 'takvim' && !await onayla('Takvimde kaydedilmemiş değişiklik var. Kaydetmeden geçilsin mi?')) return; DN.r = dnYeni(); DN.ekran = 'form'; DN.degisti = false; dnCiz(); return; }
    if (x === 'liste' || x === 'takvim') { if (DN.degisti && !await onayla('Kaydedilmemiş değişiklikler var. Kaydetmeden çıkılsın mı?')) return; if (DN.degisti && DN.ekran === 'takvim') { DN.M = null; await denetim(); }
      DN.ekran = x; DN.r = null; DN.degisti = false; DN.sec = null; dnCiz(); window.scrollTo(0, 0); return; }
    if (x === 'ozdeg' && r) { r.ozdeg = !r.ozdeg; b.classList.toggle('secili', r.ozdeg); DN.degisti = true; return; }
    if (x === 'kaydet' && r) {
      if (!r.ogr.trim()) { uyar('Öğretmenin adını yazın.'); return; } if (!r.tarih) { uyar('Denetim tarihini girin.'); return; }
      const h = dnHesap(r); if (h.takipGerek && !(r.takip === 'e' && r.takipTarih)) { uyar(`${h.bir ? '1 puan verilen ölçüt var' : 'Genel düzey ' + h.duzey}. Kılavuza göre gelişim hedefi belirlenir ve takip denetimi planlanır: H bölümünde "Evet" seçip planlanan tarihi girin.`); return; }
      if (!r.id) r.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      r.yuzde = h.y == null ? null : Math.round(h.y * 10) / 10; r.duzey = h.duzey; r.guncel = new Date().toISOString();
      const i = DN.M.D.findIndex(z => z.id === r.id), kopya = JSON.parse(JSON.stringify(r)), eski = DN.M.D.slice();
      if (i < 0) DN.M.D.push(kopya); else DN.M.D[i] = kopya;
      if (await dnKaydet()) { dnFormCiz(); bilgi('Kaydedildi.', 'yesil'); } else DN.M.D = eski; return; }
    if (x === 'sil' && r && r.id) { if (!await onayla(`${r.ogr} için ${dnTarih(r.tarih)} tarihli denetim kaydı silinsin mi?`)) return; const eski = DN.M.D.slice(); DN.M.D = DN.M.D.filter(z => z.id !== r.id);
      if (await dnKaydet()) { DN.ekran = 'liste'; DN.r = null; dnCiz(); } else DN.M.D = eski; return; }
    if (x === 'yazdir' && r) { C.belgeOnizle(dnBelge(r, 2), 'Ders Denetim Formu · ' + (r.ogr || '')); return; }
    if (x === 'bos') { C.belgeOnizle(dnBelge(null, 1), 'Ders Denetim Formu (boş)'); return; }
    if (x === 'oz') { C.belgeOnizle(dnOzBelge(null), 'Öz Değerlendirme Formu'); return; }
    if (x === 'ozbu' && r) { C.belgeOnizle(dnOzBelge(r), 'Öz Değerlendirme Formu · ' + (r.ogr || '')); return; }
    if (x === 'rapor') { belgeGoster(dnRapor(), `Ders Denetimi ${DN.don}. Dönem Raporu`, false); return; }
    if (x === 'kilavuz') { try { const y = await fetch('disiplin/denetim-kilavuz.html?v=202612161200'); if (!y.ok) throw new Error(y.status); C.belgeOnizle(dnResmi('Ders Denetimi Kılavuzu', await y.text()), 'Ders Denetimi Kılavuzu'); } catch (e) { uyar('Kılavuz açılamadı: ' + (e.message || e)); } return; }
    if (x === 'dhEkle') { const T = DN.M.T, dd = (kok.querySelector('#dnDhD') || {}).value, z = (kok.querySelector('#dnDhZ') || {}).value; if (!dd || !z) return; T.dHaric = T.dHaric || []; if (!T.dHaric.some(h => h.d === dd && h.z === z)) T.dHaric.push({ d: dd, z }); DN.degisti = true; dnTakvimCiz(); return; }
    if (x === 'muafEkle') { const el = kok.querySelector('#dnMuafAd'), T = DN.M.T, a = el ? el.value.trim() : ''; if (!a) { uyar('Adı yazın.'); return; } if (!dnMuafMi(T, a)) T.muaf.push(a); DN.degisti = true; dnTakvimCiz(); return; }
    if (x === 'olustur') { const T = DN.M.T; if ((T.saatKapali || []).length >= dnSaatSay()) { uyar('Bütün ders saatleri kapalı. En az bir saati açın.'); return; } if ((T.plan || []).length && !await onayla('Mevcut takvim silinip yeniden oluşturulsun mu? Habersiz işaretleri ve elle yaptığınız değişiklikler kaybolur; "sabit" işaretli gözlemler yerinde kalır.')) return; dnOlustur(); DN.degisti = true; dnTakvimCiz(); return; }
    if (x === 'kapat') { const el = kok.querySelector('#dnKapaliT'), T = DN.M.T; if (!el || !el.value) { uyar('Kapatılacak günü seçin.'); return; } T.kapali = [...new Set([...(T.kapali || []), el.value])].sort(); DN.degisti = true; dnTakvimCiz(); return; }
    if (x === 'tkaydet') { if (await dnKaydet()) { dnTakvimCiz(); bilgi('Takvim kaydedildi.', 'yesil'); } return; }
    if (x === 'tyazdir') { if (!(DN.M.T.plan || []).length) { uyar('Önce takvimi oluşturun.'); return; } belgeGoster(dnTakvimBelge(), 'Ders Denetim Takvimi', false); return; }
    if (x === 'duyuru') { C.belgeOnizle(dnDuyuru(), 'Ders Denetimi Duyurusu'); return; }
  }
  // ------- takvim
  function dnTakvimVars() {
    const T = DN.M.T, Z = zmZumreler().map(z => z.ad);
    if (!T.bas) { const d = new Date(); d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7)); T.bas = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
    if (!T.bit) T.bit = dnGunEk(T.bas, 32);
    if (!T.gunde) T.gunde = 2; if (T.atla == null) T.atla = true;
    T.sira = (T.sira || []).filter(z => Z.includes(z)).concat(Z.filter(z => !(T.sira || []).includes(z)));
    T.haric = T.haric || []; T.kapali = T.kapali || []; T.plan = T.plan || []; T.saatKapali = T.saatKapali || []; if (!Array.isArray(T.muaf)) T.muaf = DN_IDARECI.slice();
    return T;
  }
  const DN_IDARECI = [MUDUR, 'Mehmet TATAR', 'Mürüvvet ACAR', 'Özgür CAN'];
  const dnAdAnah = a => norm(a).replace(/ /g, '');
  const dnMuafMi = (T, o) => (T.muaf || []).some(m => dnAdAnah(m) === dnAdAnah(o));
  const dnDersUygun = (z, d) => !/hedef temelli|htde|destek|rehberlik|sosyal etkinlik/i.test(d) && (!/sanat/i.test(d) || z === 'Görsel Sanatlar') && zmBrans(d) === z;
  const dnBransDers = (z, o, t) => dnDersleri(o, t).filter(x => dnDersUygun(z, x.ders));
  const dnDuzey_ = s => (/^(\d+)/.exec(String(s || '')) || [])[1] || '';
  const dnSinifAcik = (T, z, s) => { const d = dnDuzey_(s); return !(T.duzeyKapali || []).includes(d) && !(z && (T.dHaric || []).some(h => h.d === d && h.z === z)); };
  const dnAcik = (T, L, z) => L.filter(x => !(T.saatKapali || []).includes(x.saat) && dnSinifAcik(T, z, x.sinif));
  const dnSaatSay = () => Math.max((((PRG && PRG.zil) || {}).normal || []).length, 8);
  const dnYapildi = p => (DN.M.D || []).some(r => r.ogr === p.o && (r.tk === `${p.t}|${p.o}` || r.tarih === p.t));
  const dnKapaliMi = (T, t) => (T.kapali || []).includes(t) || DY_RESMI.includes(t.slice(5));
  function dnOlustur() {
    const T = dnTakvimVars(), Zm = new Map(zmZumreler().map(z => [z.ad, z.O])), don = dnDonem(T.bas);
    const den = new Set(T.atla ? DN.M.D.filter(r => dnDonem(r.tarih) === don).map(r => r.ogr) : []);
    const SP = (T.plan || []).filter(p => p.s && p.t >= T.bas && p.t <= T.bit), SBk = new Set(SP.map(p => p.t + '|' + p.saat)); SP.forEach(p => den.add(p.o));
    const Q0 = T.sira.filter(z => !T.haric.includes(z)).flatMap(z => (Zm.get(z) || []).filter(o => !den.has(o) && !dnMuafMi(T, o)).map(o => ({ o, z })));
    const hafta = Array.from({ length: 7 }, (_, k) => dnGunEk(T.bas, k)), dersVar = q => hafta.some(t => dnAcik(T, dnBransDers(q.z, q.o, t), q.z).length);
    const Q = Q0.filter(q => dersVar(q)), dersiz = Q0.filter(q => !dersVar(q));
    const G = []; for (let t = T.bas; t <= T.bit; t = dnGunEk(t, 1)) { const g = new Date(t + 'T12:00').getDay(); if (g !== 0 && g !== 6 && !dnKapaliMi(T, t)) G.push(t); }
    const n = Q.length, gunde = Math.max(1, +T.gunde || 2), SL = [], slotNo = new Map(), E = [], ilk = [], ekle = (u, v, c, w) => { E.push({ v, c, w, s: ilk[u] }); ilk[u] = E.length - 1; E.push({ v: u, c: 0, w: -w, s: ilk[v] }); ilk[v] = E.length - 1; };
    const TA = [];
    Q.forEach((q, r) => { const hedef = Math.floor(r / gunde);
      G.forEach((t, di) => { for (const x of dnAcik(T, dnBransDers(q.z, q.o, t), q.z)) { const k = t + '|' + x.saat; if (SBk.has(k)) continue; if (!slotNo.has(k)) { slotNo.set(k, SL.length); SL.push({ t, di, saat: x.saat }); }
        TA.push([r, slotNo.get(k), Math.abs(di - hedef) * 20 + Math.abs(x.saat - 4), x]); } }); });
    const kS = 0, kT = 1, kSl = 1 + n, kG = kSl + SL.length, kH = kG + G.length, N = kH + 1; for (let i = 0; i < N; i++) ilk[i] = -1;
    for (let r = 0; r < n; r++) ekle(kS, kT + r, 1, 0);
    const ders = new Map(); for (const [r, sl, w, x] of TA) { ekle(kT + r, kSl + sl, 1, w); ders.set(E.length - 2, x); }
    SL.forEach((x, i) => ekle(kSl + i, kG + x.di, 1, 0)); G.forEach((t, di) => ekle(kG + di, kH, Math.max(0, gunde - SP.filter(p => p.t === t).length), 0));
    for (;;) { const d = new Array(N).fill(Infinity), on = new Array(N).fill(-1), ic = new Array(N).fill(false), K = [kS]; d[kS] = 0;
      while (K.length) { const u = K.shift(); ic[u] = false; for (let e = ilk[u]; e !== -1; e = E[e].s) { const x = E[e]; if (x.c > 0 && d[u] + x.w < d[x.v]) { d[x.v] = d[u] + x.w; on[x.v] = e; if (!ic[x.v]) { ic[x.v] = true; K.push(x.v); } } } }
      if (d[kH] === Infinity) break;
      for (let v = kH; v !== kS; v = E[on[v] ^ 1].v) { E[on[v]].c--; E[on[v] ^ 1].c++; } }
    const plan = [], kalan = [];
    Q.forEach((q, r) => { let bul = null; for (let e = ilk[kT + r]; e !== -1; e = E[e].s) if (ders.has(e) && E[e].c === 0) { bul = e; break; }
      if (!bul && bul !== 0) { kalan.push(q.o); return; } const sl = SL[E[bul].v - kSl], x = ders.get(bul);
      plan.push({ t: sl.t, z: q.z, o: q.o, saat: x.saat, sinif: x.sinif, ders: x.ders, h: false, r }); });
    SP.forEach(p => plan.push(Object.assign({}, p, { r: -1 })));
    plan.sort((a, b) => a.t.localeCompare(b.t) || a.r - b.r); plan.forEach(p => delete p.r);
    T.plan = plan; T.kalan = kalan.concat(dersiz.map(q => q.o)); T.olusturma = bugun();
  }
  async function dnPdfOku(f) {
    const pdfjs = await import(new URL('soru/pdf.min.mjs', location.href).href); pdfjs.GlobalWorkerOptions.workerSrc = new URL('soru/pdf.worker.min.mjs', location.href).href;
    const doc = await pdfjs.getDocument({ data: new Uint8Array(await f.arrayBuffer()) }).promise, P = [], TR = /^(\d{2})\.(\d{2})\.(\d{4})$/;
    for (let s = 1; s <= doc.numPages; s++) {
      const S = []; for (const i of (await (await doc.getPage(s)).getTextContent()).items) { const t = (i.str || '').trim(); if (!t) continue; const x = i.transform[4], y = i.transform[5], l = S.find(q => Math.abs(q.y - y) < 2.5); (l || (S.push({ y, W: [] }), S[S.length - 1])).W.push({ x, t }); }
      S.sort((a, b) => b.y - a.y).forEach(l => l.W.sort((a, b) => a.x - b.x));
      const B = S.filter(l => TR.test(l.W[0].t) && l.W.length >= 6 && l.W[1].t !== '–'); if (!B.length) continue;
      const K = B[0].W.map(w => w.x);
      B.forEach((l, k) => { const alt = k + 1 < B.length ? B[k + 1].y : -1e9, c = K.map(() => '');
        for (const m of S) { if (m.y > l.y + 1 || m.y <= alt + 1 || l.y - m.y > 28) continue;
          for (const w of m.W) { let j = 0; K.forEach((x, n) => { if (w.x >= x - 3) j = n; }); c[j] += (c[j] && !c[j].endsWith('-') ? ' ' : '') + w.t; } }
        P.push(c); }); }
    const plan = []; for (const c of P) { const m = TR.exec(c[0]), sa = /(\d+)\.\s*ders/.exec(c.join(' ')); if (!m || !sa || c.length < 7) continue;
      plan.push({ t: `${m[3]}-${m[2]}-${m[1]}`, z: c[2].trim(), o: c[3].trim(), saat: +sa[1], sinif: c[c.length - 2].replace(/\s+/g, ''), ders: c[c.length - 1].trim(), h: false }); }
    return plan;
  }
  async function dnPdfYukle(ev) {
    const t = ev.target, f = t.files && t.files[0]; t.value = ''; if (!f) return;
    let plan; try { bilgi('PDF okunuyor…'); plan = await dnPdfOku(f); } catch (e) { bilgi(''); uyar('PDF okunamadı: ' + (e.message || e)); return; }
    if (!plan.length) { bilgi(''); uyar('Bu PDF\'te denetim takvimi satırı bulunamadı. Atlas\'ın "Yazdır (öğretmenler odası panosu)" çıktısını seçin.'); return; }
    plan.sort((a, b) => a.t.localeCompare(b.t) || a.saat - b.saat);
    const T = DN.M.T, gun = new Map(); plan.forEach(p => gun.set(p.t, (gun.get(p.t) || 0) + 1));
    if ((T.plan || []).length && !await onayla(`Mevcut takvim (${T.plan.length} gözlem) silinip PDF'teki ${plan.length} gözlem aynen yüklensin mi?`)) { bilgi(''); return; }
    T.plan = plan; T.bas = plan[0].t; T.bit = plan[plan.length - 1].t; T.gunde = Math.max(...gun.values()); T.kalan = []; T.olusturma = bugun();
    DN.degisti = true; DN.ekran = 'takvim';
    if (await dnKaydet()) { dnTakvimCiz(); bilgi(`PDF'teki ${plan.length} gözlem (${gun.size} gün) takvime yüklendi ve kaydedildi.`, 'yesil'); } else dnTakvimCiz();
  }
  function dnTakas(i) {
    const P = DN.M.T.plan, a = P[i]; if (!a) return;
    if (DN.sec == null) { DN.sec = i; dnTakvimCiz(); return; }
    const j = DN.sec; DN.sec = null; if (j === i) { dnTakvimCiz(); return; }
    const b = P[j], yer = (p, o, t, diger) => { const z = o === a.o ? a.z : b.z, L = dnAcik(DN.M.T, dnBransDers(z, o, t), z).filter(x => !P.some(q => q !== p && q !== diger && q.t === t && q.saat === x.saat)); return L.find(x => x.saat === p.saat) || L[0]; };
    const xa = yer(a, b.o, a.t, b), xb = yer(b, a.o, b.t, a);
    if (!xa || !xb) { uyar(`${!xa ? b.o + ', ' + dnTarih(a.t) : a.o + ', ' + dnTarih(b.t)} günü ders programında uygun dersi olmadığı için yer değiştirilemedi.`); dnTakvimCiz(); return; }
    [a.o, b.o] = [b.o, a.o]; [a.z, b.z] = [b.z, a.z];
    Object.assign(a, { saat: xa.saat, sinif: xa.sinif, ders: xa.ders }); Object.assign(b, { saat: xb.saat, sinif: xb.sinif, ders: xb.ders });
    DN.degisti = true; dnTakvimCiz();
  }
  function dnTakvimCiz() {
    const T = dnTakvimVars(), Zm = new Map(zmZumreler().map(z => [z.ad, z.O])), P = T.plan;
    const gunler = [...new Set(P.map(p => p.t))].sort(), en = Math.max(T.gunde, ...gunler.map(t => P.filter(p => p.t === t).length));
    kok.innerHTML = bas('Denetim takvimi', 'zümre zümre · saatler ders programından · tatil ve kapalı günler atlanır', `<button class="birincil" data-dnx="tkaydet">Kaydet</button><button class="ikincil" data-dnx="liste">Denetim listesi</button>`) + rkSekme('takvim') +
      `<div class="kart"><div class="id-form">${['bas', 'bit'].map(k => `<label>${k === 'bas' ? 'Başlangıç' : 'Bitiş (en geç)'}<input type="date" data-dnt="${k}" value="${esc(T[k])}"></label>`).join('')}
        <label>Günde kaç öğretmen<input type="number" min="1" max="6" data-dnt="gunde" value="${T.gunde}"></label>
        <label>Kapalı gün ekle (sınav, gezi, tatil)<span class="id-satir"><input type="date" id="dnKapaliT"><button class="ikincil" data-dnx="kapat">Kapat</button></span></label></div>
        ${T.kapali.length ? `<div class="id-satir" style="margin-top:8px"><span class="soluk kucuk">Kapalı günler:</span>${T.kapali.map(t => `<button class="cip mini" data-dnzk="${t}" title="Kaldır">${dnTarih(t)} ✕</button>`).join('')}</div>` : ''}
        <span class="id-et">Denetime açık ders saatleri · dokununca kapanır / açılır</span>
        <div class="id-satir">${Array.from({ length: dnSaatSay() }, (_, i) => { const n = i + 1, ka = T.saatKapali.includes(n); return `<button type="button" class="cip${ka ? '' : ' secili'}" data-dnss="${n}" title="${esc(dnZil(n))}">${ka ? '✕ ' : ''}${n}. ders</button>`; }).join('')}</div>
        <span class="id-et">Denetime açık sınıf düzeyleri · dokununca kapanır / açılır</span>
        <div class="id-satir">${['9', '10', '11', '12'].map(d => { const ka = (T.duzeyKapali || []).includes(d); return `<button type="button" class="cip${ka ? '' : ' secili'}" data-dndz="${d}">${ka ? '✕ ' : ''}${d}. sınıf</button>`; }).join('')}</div>
        <span class="id-et">Düzeye göre hariç dersler · ör. 11. sınıf Türk Dili ve Edebiyatı</span>
        <div class="id-satir">${(T.dHaric || []).map((h, i) => `<button type="button" class="cip mini" data-dndh="${i}" title="Kaldır">${esc(h.d)}. sınıf · ${esc(h.z)} ✕</button>`).join('')}<select id="dnDhD" style="max-width:110px">${['9', '10', '11', '12'].map(d => `<option value="${d}">${d}. sınıf</option>`).join('')}</select><select id="dnDhZ" style="max-width:240px">${T.sira.map(z => `<option value="${esc(z)}">${esc(z)}</option>`).join('')}</select><button type="button" class="ikincil" data-dnx="dhEkle">Ekle</button></div>
        <span class="id-et">Denetim dışı (müdür, müdür yardımcıları) · takvime alınmaz</span>
        <div class="id-satir">${T.muaf.map((m, i) => `<button type="button" class="cip mini" data-dnmk="${i}" title="Listeden çıkar">${esc(m)} ✕</button>`).join('')}<input id="dnMuafAd" list="dnMuafL" placeholder="Ad soyad ekle" style="max-width:200px"><datalist id="dnMuafL">${ogretmenler().map(o => `<option value="${esc(o.ad)}">`).join('')}</datalist><button type="button" class="ikincil" data-dnx="muafEkle">Ekle</button></div>
        <span class="id-et">Zümre sırası · sürükleyip bırakın; dokununca takvime alınır / çıkarılır</span>
        <div class="dn-zm" id="dnZm">${T.sira.map((z, i) => { const ha = T.haric.includes(z); return `<button type="button" class="dn-zc${ha ? ' haric' : ''}" draggable="true" data-dnzh="${esc(z)}" data-dnsira="${i}"><i>${ha ? '' : i + 1 - T.sira.slice(0, i).filter(y => T.haric.includes(y)).length}</i>${esc(z)} · ${(Zm.get(z) || []).filter(o => !dnMuafMi(T, o)).length}</button>`; }).join('')}</div>
        <div class="soluk kucuk" style="margin-top:8px">Seçilen aralıkta ve açık saatlerde en çok öğretmen denetlenecek şekilde planlanır; zümre sırası mümkün olduğunca korunur (sığdırmak için bir zümre bitmeden diğerine geçilebilir) · öğretmenin o gün kendi branş dersi olan saat seçilir (hedef temelli destek, sanat ve başka branş dersleri seçilmez) · aynı gün iki gözlem aynı saate düşmez${T.saatKapali.length ? ' · kapalı saatlere (' + T.saatKapali.slice().sort((a, b) => a - b).map(n => n + '.').join(', ') + ' ders) gözlem konmaz' : ''}${T.atla ? ' · bu dönem denetlenmiş öğretmenler atlanır' : ''}.</div>
        <div class="dugmeler dg-1" style="justify-content:flex-start;margin:12px 0 0;flex-wrap:wrap"><button class="birincil" data-dnx="olustur">Takvimi oluştur</button><button class="ikincil" data-dnx="tyazdir">Yazdır (öğretmenler odası panosu)</button><button class="ikincil" data-dnx="duyuru">Duyuru metni</button><label class="ikincil" style="cursor:pointer">PDF'den takvim yükle<input type="file" data-dnpdf accept=".pdf" hidden></label></div><div id="idBilgi" class="id-bilgi"></div></div>` +
      (P.length ? `<div class="kart"><div class="soluk kucuk" style="margin-bottom:8px">${P.length} gözlem · ${gunler.length} gün${DN.sec != null ? ' · <b style="color:var(--neon)">yer değiştirilecek ikinci öğretmene dokunun</b>' : ' · yer değiştirmek için iki öğretmenin adına sırayla dokunun'}</div><div class="id-kaydir"><table class="ds-tablo dn-tk"><tr><th>Gün</th><th>Zümre</th>${Array.from({ length: en }, (_, i) => `<th>${i + 1}. gözlem</th>`).join('')}</tr>
        ${gunler.map(t => { const G = P.map((p, i) => [p, i]).filter(([p]) => p.t === t), zs = [...new Set(G.map(([p]) => p.z))].join(' → ');
          return `<tr><td style="white-space:nowrap"><b>${dnTarih(t)}</b><div class="soluk kucuk">${dnGunAd(t)}</div></td><td>${esc(zs)}</td>${G.map(([p, i]) => { const L = dnBransDers(p.z, p.o, p.t).filter(x => x.saat === p.saat || (!(T.saatKapali || []).includes(x.saat) && dnSinifAcik(T, p.z, x.sinif))), ok = dnYapildi(p);
            return `<td class="dn-hc${DN.sec === i ? ' sec' : ''}"><button type="button" class="dn-ad" data-dnsw="${i}">${ok ? '✓ ' : ''}${esc(p.o)}</button>
              <select data-dnsl="${i}">${L.length && !L.some(x => x.saat === p.saat) ? `<option value="${p.saat}|${esc(p.sinif)}|${esc(p.ders)}" selected>${p.saat}. ders · ${esc(p.sinif)} · ${esc(p.ders)}</option>` : ''}${L.map(x => `<option value="${x.saat}|${esc(x.sinif)}|${esc(x.ders)}" ${x.saat === p.saat ? 'selected' : ''}>${x.saat}. ders · ${esc(x.sinif)} · ${esc(x.ders)}</option>`).join('') || `<option>${p.saat}. ders · ${esc(p.sinif)}</option>`}</select>
              <div class="id-satir" style="margin-top:4px"><button type="button" class="cip mini${p.h ? ' secili' : ''}" data-dnh="${i}">habersiz</button><button type="button" class="cip mini${p.s ? ' secili' : ''}" data-dns="${i}" title="Takvim yeniden oluşturulurken bu gözlem yerinde kalır">sabit</button>${ok ? '<span class="soluk kucuk">denetlendi</span>' : `<button type="button" class="cip mini" data-dnbas="${i}">Denetime başla</button>`}</div></td>`; }).join('')}${'<td></td>'.repeat(en - G.length)}</tr>`; }).join('')}</table></div>
        ${(T.kalan || []).length ? `<div class="id-uyari">Takvime sığmayan ya da bu aralıkta programında dersi bulunmayan öğretmenler (${T.kalan.length}): ${T.kalan.map(esc).join(', ')}. Bitiş tarihini ileri alıp yeniden oluşturabilirsiniz.</div>` : ''}</div>`
        : '<div class="kart soluk">Henüz takvim yok. Tarihleri ve zümre sırasını seçip "Takvimi oluştur"a basın.</div>');
    const zm = kok.querySelector('#dnZm');
    if (zm) { zm.ondragstart = e => { const c = e.target.closest('[data-dnsira]'); if (c) { DN.surukle = +c.dataset.dnsira; e.dataTransfer.effectAllowed = 'move'; } };
      zm.ondragover = e => { if (DN.surukle != null) e.preventDefault(); };
      zm.ondrop = e => { e.preventDefault(); const c = e.target.closest('[data-dnsira]'); if (!c || DN.surukle == null) return; const S_ = T.sira, [z] = S_.splice(DN.surukle, 1); S_.splice(+c.dataset.dnsira, 0, z); DN.surukle = null; DN.degisti = true; dnTakvimCiz(); }; }
  }
  // ------- çıktılar
  const DN_RCSS = `@page{size:A4;margin:12mm 13mm}body{font-family:"Times New Roman",Times,serif;font-size:10pt;color:#000;margin:0;padding:12mm 13mm}@media print{body{padding:0}}
h1{font-size:12pt;text-align:center;margin:0 0 3mm}h2{font-size:10.5pt;margin:4mm 0 1.5mm}h3{font-size:10pt;margin:3mm 0 1mm}p{margin:1.2mm 0}table{width:100%;border-collapse:collapse;margin:1mm 0 2mm}
td,th{border:.25mm solid #000;padding:1mm 1.6mm;vertical-align:top;text-align:left;font-size:9pt}th{background:#eee}.o{text-align:center;width:6mm}.k{font-size:8.5pt}.nu{page-break-before:always;break-before:page}
.sat{border-bottom:.25mm dotted #000;height:6.5mm}.imza td{border:none;width:50%;padding:1mm 4mm;font-size:9.5pt}tr{page-break-inside:avoid}.ust{text-align:center;font-weight:bold;font-size:11pt;line-height:1.35;margin-bottom:3mm}h2,h3{page-break-after:avoid;break-after:avoid}.blok{page-break-inside:avoid;break-inside:avoid}`;
  const dnResmi = (baslik, govde) => `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>${esc(baslik)}</title><style>${DN_RCSS}</style></head><body>${govde}</body></html>`;
  const dnKut = a => a ? '☒' : '☐';
  const dnSat = (n, metin) => metin ? `<p style="white-space:pre-wrap;border-bottom:.25mm dotted #000;min-height:${n * 6.5}mm">${esc(metin)}</p>` : '<div class="sat"></div>'.repeat(n);
  function dnBelge(r, nusha) {
    const bos = !r; r = r || dnYeni({ tarih: '', yapan: '', unvan: '' }); const h = dnHesap(r), ti = r.tarih ? dnTarih(r.tarih).replace(/\./g, '/') : '…/…/20….';
    const don = r.tarih ? dnDonem(r.tarih) : '', yil = r.tarih ? (r.yil || egitimYili()).replace('-', ' – ') : '20…. – 20….';
    const sat = (a, b) => `<tr><th style="width:38%">${a}</th><td>${b}</td></tr>`;
    const tek = `<div class="ust">ÜMRANİYE MERKEZ ANADOLU LİSESİ MÜDÜRLÜĞÜ<br>ÖĞRETMEN DERS GÖZLEM VE DENETİM FORMU</div>
      <h2>A. Genel Bilgiler</h2><table>${sat('Eğitim-Öğretim Yılı / Dönem', `${esc(yil)} / ${don || '…..'} . Dönem`)}${sat('Öğretmenin Adı Soyadı', esc(r.ogr))}${sat('Branşı', esc(r.brans))}${sat('Sınıf / Şube', esc(r.sinif))}${sat('Dersin Adı', esc(r.ders))}${sat('Konu / Öğrenme Çıktısı', esc(r.konu))}
        ${sat('Tarih ve Ders Saati', `${ti} ${r.saat ? r.saat + '. ders' : '….. . ders'} (${dnZil(+r.saat) || '…:… – …:…'})`)}${sat('Gözlem Süresi', `${esc(r.sure || '……')} dakika`)}${sat('Denetim Türü', DN_TUR.map(t => `${dnKut(r.tur === t && !bos)} ${t}`).join('&nbsp; '))}
        ${sat('Ön Görüşme', `${dnKut(r.ongorusme === 'Yapıldı')} Yapıldı &nbsp; ${dnKut(r.ongorusme === 'Yapılmadı')} Yapılmadı`)}${sat('Denetimi Yapan', esc(r.yapan))}${sat('Sınıf Mevcudu / Derste Bulunan', `${esc(r.mevcut || '……')} / ${esc(r.bulunan || '……')}`)}</table>
      <h2>B. Denetime Esas Belgelerin İncelenmesi</h2><p class="k">Belgeler Kılavuz Madde 1.7'ye göre incelenir. Bu bölüm puana dahil edilmez; bulgular C bölümündeki ölçütlerin gözlem notunda gerekçe olarak anılabilir.</p>
      <table><tr><th style="width:7mm">No</th><th>Belge</th><th class="o" style="width:15mm">Mevcut ve uygun</th><th class="o" style="width:15mm">Eksik / güncel değil</th><th class="o" style="width:13mm">İlgili değil</th><th style="width:34mm">Açıklama</th></tr>
        ${DN_B.map((b, i) => { const k = 'B' + (i + 1), v = r.B[k]; return `<tr><td>${k}</td><td>${esc(b)}</td><td class="o">${dnKut(v === 'u')}</td><td class="o">${dnKut(v === 'e')}</td><td class="o">${dnKut(v === 'i')}</td><td>${esc(r.Ba[k] || '')}</td></tr>`; }).join('')}</table>
      <p>Eksik / güncel olmayan belgeler ve tamamlama için verilen süre:</p>${dnSat(1, r.Beksik)}<p>Belge incelemesine ilişkin genel not:</p>${dnSat(1, r.Bnot)}
      <h2>C. Değerlendirme</h2><p class="k">Puan ölçeği: 4 Çok iyi, 3 İyi, 2 Orta, 1 Yetersiz, – Gözlenemedi. Puanlamada Kılavuz Madde 1.10'daki düzey tanımları esas alınır. Her ölçüt için gözlenen somut kanıt “Gözlem notu” sütununa yazılır.</p>
      ${DN_C.map(([ad, L], i) => `<h3>${i + 1}. ${ad}</h3><table><tr><th style="width:8mm">No</th><th>Ölçüt</th>${['4', '3', '2', '1', '–'].map(x => `<th class="o">${x}</th>`).join('')}<th style="width:42mm">Gözlem notu (kanıt)</th></tr>
        ${L.map(([no, m]) => { const v = r.C[no]; return `<tr><td>${no}</td><td>${esc(m)}</td>${[4, 3, 2, 1, 'g'].map(x => `<td class="o">${dnKut(v === x || String(v) === String(x))}</td>`).join('')}<td>${esc(r.N[no] || '')}</td></tr>`; }).join('')}</table>`).join('')}
      <h2>D. Puan Tablosu</h2><table><tr><th>Alan</th><th>Ölçüt sayısı</th><th>Puanlanan ölçüt sayısı</th><th>Alınan puan</th><th>Azami puan (puanlanan × 4)</th></tr>
        ${h.A.map((a, i) => `<tr><td>${i + 1}. ${a.ad}</td><td>${a.say}</td><td>${bos ? '' : a.n}</td><td>${bos ? '' : a.al}</td><td>${bos ? '' : a.az}</td></tr>`).join('')}<tr><th>TOPLAM</th><th>25</th><th>${bos ? '' : h.n}</th><th>${bos ? '' : h.al}</th><th>${bos ? '' : h.az}</th></tr></table>
      <p>Başarı yüzdesi: (Toplam alınan puan ÷ Toplam azami puan) × 100 = % ${h.y == null ? '……' : (Math.round(h.y * 10) / 10).toLocaleString(tr)}</p>
      <p>Genel düzey: ${[['Çok iyi', '%85+'], ['İyi', '%70–84'], ['Orta', '%50–69'], ['Yetersiz', '%50 altı']].map(([d, a]) => `${dnKut(h.duzey === d)} ${d} (${a})`).join('&nbsp; ')}</p>
      <h2>E. Gözlem Notları</h2><p>Dersin güçlü yönleri:</p>${dnSat(2, r.guclu)}<p>Gelişime açık yönler:</p>${dnSat(2, r.gelisim)}<p>Öneriler / gelişim hedefleri ve takip tarihi:</p>${dnSat(2, r.oneri)}
      <h2>F. Öğretmenin Görüşü</h2><p>${dnKut(r.ozdeg)} Öz değerlendirmemi yaptım ve görüşmeye getirdim.</p>${dnSat(2, r.gorus)}
      <p>${dnKut(r.kabul === 'k')} Değerlendirmeyi kabul ediyorum &nbsp; ${dnKut(r.kabul === 'r')} Değerlendirmeye katılmıyorum (gerekçe yukarıda; itiraz için Kılavuz Madde 1.14)</p>
      <h2>G. Geri Bildirim Görüşmesi</h2><p>Görüşme tarihi: ${r.gorTarih ? dnTarih(r.gorTarih).replace(/\./g, '/') : '…/…/20….'} &nbsp; Süre: ${esc(r.gorSure || '……')} dakika</p><p>Görüşmede birlikte varılan kararlar:</p>${dnSat(2, r.gorKarar)}
      <div class="blok"><h2>H. Sonuç ve Takip</h2><p>Takip denetimi gerekli mi? ${dnKut(r.takip === 'e')} Evet (planlanan tarih: ${r.takipTarih ? dnTarih(r.takipTarih).replace(/\./g, '/') : '…/…/20….'}) &nbsp; ${dnKut(r.takip === 'h')} Hayır</p><h2>I. İmzalar</h2><table class="imza"><tr><td><b>Denetimi Yapan</b></td><td><b>Öğretmen</b></td></tr><tr><td>Adı Soyadı: ${esc(r.yapan) || '…………………'}</td><td>Adı Soyadı: ${esc(r.ogr) || '…………………'}</td></tr>
        <tr><td>Unvanı: ${esc(r.unvan) || '…………………'}</td><td>Branşı: ${esc(r.brans) || '…………………'}</td></tr><tr><td>Tarih: …/…/20….</td><td>Tarih: …/…/20….</td></tr><tr><td style="height:12mm">İmza:</td><td>İmza:</td></tr></table>
      <p class="k">Bu form iki nüsha düzenlenir; bir nüshası öğretmene verilir, diğeri okul müdürlüğünde Kılavuz Madde 1.15'e göre saklanır. Öğretmenin imzası, formun kendisine tebliğ edildiğini gösterir; değerlendirmeyi kabul anlamına gelmez.</p></div>`;
    return dnResmi('Ders Denetim Formu', Array.from({ length: nusha }, (_, i) => `<div class="${i ? 'nu' : ''}">${tek}</div>`).join(''));
  }
  function dnOzBelge(r) {
    const sat = (a, b) => `<tr><th style="width:38%">${a}</th><td>${b}</td></tr>`;
    return dnResmi('Öz Değerlendirme Formu', `<div class="ust">ÜMRANİYE MERKEZ ANADOLU LİSESİ MÜDÜRLÜĞÜ<br>ÖĞRETMEN ÖZ DEĞERLENDİRME FORMU</div><p class="k" style="text-align:center">(Ders Denetim Formu C bölümü · öz değerlendirme puana dahil edilmez; geri bildirim görüşmesinde iki bakış açısı karşılaştırılır)</p>
      <table>${sat('Öğretmenin Adı Soyadı', esc(r ? r.ogr : ''))}${sat('Branşı', esc(r ? r.brans : ''))}${sat('Sınıf / Şube · Ders', esc(r ? [r.sinif, r.ders].filter(Boolean).join(' · ') : ''))}${sat('Gözlem tarihi', r && r.tarih ? dnTarih(r.tarih) : '…/…/20….')}</table>
      <p class="k">Puan ölçeği: 4 Çok iyi, 3 İyi, 2 Orta, 1 Yetersiz, – Gözlenemedi.</p>
      ${DN_C.map(([ad, L], i) => `<h3>${i + 1}. ${ad}</h3><table><tr><th style="width:8mm">No</th><th>Ölçüt</th>${['4', '3', '2', '1', '–'].map(x => `<th class="o">${x}</th>`).join('')}<th style="width:46mm">Kendi gözlemim</th></tr>${L.map(([no, m]) => `<tr><td>${no}</td><td>${esc(m)}</td>${'<td class="o">☐</td>'.repeat(5)}<td></td></tr>`).join('')}</table>`).join('')}
      <p>Dersimde güçlü bulduğum yönler:</p>${dnSat(2)}<p>Geliştirmek istediğim yönler:</p>${dnSat(2)}<table class="imza" style="margin-top:4mm"><tr><td></td><td>Öğretmen<br>Adı Soyadı / İmza<br><br></td></tr></table>`);
  }
  function dnRapor() {
    const D = DN.M.D.filter(r => dnDonem(r.tarih) === DN.don), H = D.map(dnHesap), Y = H.filter(h => h.y != null);
    const ort = L => L.length ? L.reduce((s, x) => s + x, 0) / L.length : null;
    const olc = DN_C.flatMap(([ad, L]) => L.map(([no, m]) => { const V = D.map(r => +r.C[no]).filter(v => v >= 1 && v <= 4); return { no, m, ad, n: V.length, o: ort(V) }; })).filter(x => x.n);
    const sira = olc.slice().sort((a, b) => b.o - a.o), dz = ['Çok iyi', 'İyi', 'Orta', 'Yetersiz'].map(d => [d, H.filter(h => h.duzey === d).length]);
    const eks = DN_B.map((b, i) => [b, D.filter(r => r.B['B' + (i + 1)] === 'e').length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
    const t = (x, b) => `<tr><td>${x.no}</td><td>${esc(x.m)}</td><td>${(Math.round(x.o * 100) / 100).toLocaleString(tr)}</td><td>${x.n}</td></tr>`;
    const govde = `<p class="k">Kişisel bilgi içermez (Kılavuz Aşama 7). ${egitimYili()} eğitim-öğretim yılı ${DN.don}. dönem.</p>
      <table><tr><th>Yapılan denetim</th><th>Denetlenen öğretmen</th><th>Okul ortalaması</th><th>Takip denetimi planlanan</th></tr><tr><td>${D.length}</td><td>${new Set(D.map(r => r.ogr)).size}</td><td>${ort(Y.map(h => h.y)) == null ? '—' : dnYuzde(ort(Y.map(h => h.y)))}</td><td>${D.filter(r => r.takip === 'e').length}</td></tr></table>
      <h2>Genel düzey dağılımı</h2><table><tr>${dz.map(([d]) => `<th>${d}</th>`).join('')}</tr><tr>${dz.map(([, n]) => `<td>${n}</td>`).join('')}</tr></table>
      <h2>Alanlara göre ortalama</h2><table><tr><th>Alan</th><th>Ortalama başarı</th></tr>${DN_C.map(([ad], i) => { const A = H.map(h => h.A[i]).filter(a => a.n); const al = A.reduce((s, a) => s + a.al, 0), az = A.reduce((s, a) => s + a.az, 0); return `<tr><td>${i + 1}. ${ad}</td><td>${az ? dnYuzde(al / az * 100) : '—'}</td></tr>`; }).join('')}</table>
      ${sira.length ? `<h2>Okul genelinde güçlü yönler (en yüksek ortalamalı ölçütler)</h2><table><tr><th>No</th><th>Ölçüt</th><th>Ortalama (4)</th><th>Puanlanan</th></tr>${sira.slice(0, 5).map(t).join('')}</table>
      <h2>Ortak gelişim alanları ve önerilen hizmet içi eğitim konuları (en düşük ortalamalı ölçütler)</h2><table><tr><th>No</th><th>Ölçüt</th><th>Ortalama (4)</th><th>Puanlanan</th></tr>${sira.slice(-5).reverse().map(t).join('')}</table>` : '<p>Bu dönemde puanlanmış denetim yok.</p>'}
      ${eks.length ? `<h2>En sık eksik / güncel olmayan belgeler</h2><table><tr><th>Belge</th><th>Eksik bulunan denetim</th></tr>${eks.map(([b, n]) => `<tr><td>${esc(b)}</td><td>${n}</td></tr>`).join('')}</table>` : ''}
      <div class="imza"><div>${esc(MUDUR)}<br>Okul Müdürü</div></div>`;
    return belgeKabuk(`Ders Denetimi ${DN.don}. Dönem Genel Değerlendirme Raporu`, govde);
  }
  function dnTakvimBelge() {
    const T = DN.M.T, P = T.plan.filter(p => !p.h), gunler = [...new Set(P.map(p => p.t))].sort();
    const govde = `<p class="k">${dnTarih(T.bas)} – ${dnTarih(T.bit)} · Denetim türü: planlı. Habersiz denetimler bu çizelgede yer almaz. Öğretmenlerimizin gözlem günlerinde Kılavuz Madde 1.7'de sayılan belgeleri hazır bulundurmaları rica olunur.</p>
      <table><tr><th>Tarih</th><th>Gün</th><th>Zümre</th><th>Öğretmen</th><th>Ders saati</th><th>Sınıf</th><th>Ders</th></tr>${gunler.map(t => P.filter(p => p.t === t).sort((a, b) => a.saat - b.saat).map(p => `<tr><td>${dnTarih(t)}</td><td>${dnGunAd(t)}</td><td>${esc(p.z)}</td><td>${esc(p.o)}</td><td>${p.saat}. ders${dnZil(p.saat) ? ' (' + dnZil(p.saat) + ')' : ''}</td><td>${esc(p.sinif)}</td><td>${esc(p.ders)}</td></tr>`).join('')).join('')}</table>
      <div class="imza"><div>${esc(MUDUR)}<br>Okul Müdürü</div></div>`;
    return belgeKabuk('Öğretmen Ders Denetim Takvimi', govde);
  }
  function dnDuyuru() {
    const T = dnTakvimVars(), P = T.plan, b = P.length ? P[0].t : T.bas, s = P.length ? P[P.length - 1].t : T.bit, y = egitimYili(), sl = t => dnTarih(t).replace(/\./g, '/');
    return dnResmi('Ders Denetimi Duyurusu', `<div style="font-size:11.5pt;line-height:1.5"><p style="text-align:center"><b>ÜMRANİYE MERKEZ ANADOLU LİSESİ MÜDÜRLÜĞÜ</b></p><p style="text-align:center"><b>DUYURU</b></p>
      <p>Tarih: ${sl(bugun())}</p><p>Sayı: ………………</p><p>Konu: ${y} Eğitim-Öğretim Yılı Öğretmen Ders Denetimi</p><p style="margin-top:4mm">Sayın Öğretmenlerimiz,</p>
      <p style="text-align:justify">Eğitim-öğretim faaliyetlerinin kalitesinin artırılması, öğretim programlarının etkili biçimde uygulanması ve öğretmenlerimizin gelişimlerine rehberlik edilmesi amacıyla; okulumuzda ${y} eğitim-öğretim yılı ${dnDonem(b)}. döneminde ders gözlemi ve denetim çalışması yürütülecektir.</p>
      <ol style="text-align:justify"><li>Denetim, ilgili mevzuat ve okulumuz Ders Denetimi Kılavuzu çerçevesinde, tüm branş öğretmenlerimizi kapsayacak şekilde yapılacaktır.</li>
        <li>Gözlemler, ${sl(b)} – ${sl(s)} tarihleri arasında okul müdürü tarafından gerçekleştirilecektir. Denetim takvimi ekte sunulmuş olup öğretmenler odası panosunda da ilan edilmiştir.</li>
        <li>Denetimler planlı, ön bilgilendirmeli ya da habersiz olarak yapılabilecektir. Habersiz denetimlerin tarihi önceden bildirilmeyecektir.</li>
        <li>Değerlendirmede, Ders Denetim Formu'ndaki beş alan (planlama ve hazırlık, öğretim süreci, sınıf yönetimi ve iletişim, ölçme ve değerlendirme, öğretmen tutumu ve teknoloji kullanımı) ile Kılavuz'daki ölçüt düzey tanımları esas alınacaktır.</li>
        <li>Öğretmenlerimizin denetim günlerinde Kılavuz'un 1.7 maddesinde sayılan belgeleri (yıllık plan, günlük plan, ders defteri/e-Okul kayıtları, sınav belgeleri, zümre tutanakları, ders materyalleri vb.) hazır bulundurmaları gerekmektedir.</li>
        <li>Gözlemin ardından öğretmenlerimizden, dersleri için kısa bir öz değerlendirme yapmaları istenecek; her öğretmenimizle bireysel geri bildirim görüşmesi yapılarak güçlü yönler ve gelişim alanları birlikte değerlendirilecektir.</li>
        <li>Değerlendirme sonuçları gizlilik esasına göre muhafaza edilecek ve yalnızca ilgili öğretmen ve yetkili makamlarla paylaşılacaktır. Öğretmenlerimiz, katılmadıkları değerlendirmelere Kılavuz'un 1.14 maddesine göre itiraz edebilecektir.</li></ol>
      <p style="text-align:justify">Denetim çalışmasının amacı, kusur aramak değil, ders uygulamalarımızı birlikte geliştirmek ve iyi örnekleri okulumuza yaymaktır. Bu süreçte göstereceğiniz iş birliği ve katkı için teşekkür eder, çalışmalarınızda başarılar dilerim.</p>
      <p style="margin:10mm 0 0 110mm;text-align:center">${esc(MUDUR)}<br>Okul Müdürü</p><p><b>Ekler:</b></p><p>1) Ders Denetimi Kılavuzu (ölçüt düzey tanımları dahil)</p><p>2) Ders Denetim Formu</p><p>3) Denetim Takvimi</p></div>`);
  }
  function dnStil() {
    if (document.getElementById('dnStil')) return;
    const s = document.createElement('style'); s.id = 'dnStil';
    s.textContent = `.dn-iz{display:grid;grid-template-columns:1fr 280px;gap:14px;align-items:start}.dn-yan{background:var(--kart);border:1px solid var(--cizgi);border-radius:16px;padding:12px 14px;position:sticky;top:10px}.dn-yan h3{margin:0 0 6px;font-size:14px}
.dn-h{margin:0 0 8px;font-size:15px}.dn-alan{font-weight:800;margin:12px 0 4px;color:var(--neon)}.dn-t{width:100%;border-collapse:collapse}.dn-t td{padding:5px 6px;border-bottom:1px solid var(--cizgi);vertical-align:middle;font-size:13.5px}.dn-t td:nth-child(3){white-space:nowrap}.dn-t td:last-child{width:32%}.dn-t input{width:100%;box-sizing:border-box;padding:5px 8px;font-size:12.5px}
.dn-seg{display:inline-flex}.dn-seg button{min-width:32px;padding:5px 9px;border:1px solid var(--cizgi);background:var(--koyu);color:#a9bcd8;font-weight:800;cursor:pointer;margin-left:-1px}.dn-seg button:first-child{border-radius:8px 0 0 8px}.dn-seg button:last-child{border-radius:0 8px 8px 0}.dn-seg button.secili{background:var(--neon);border-color:var(--neon);color:#04222b}
.dn-pt{width:100%;font-size:13px;border-collapse:collapse}.dn-pt td,.dn-pt th{padding:4px 4px;border-bottom:1px solid var(--cizgi);text-align:left}.dn-sat{cursor:pointer}.dn-sat:hover td{background:rgba(34,232,255,.06)}.dn-duz{color:var(--r);font-weight:800}
.dn-zm{display:flex;flex-wrap:wrap;gap:6px}.dn-zc{display:inline-flex;align-items:center;gap:7px;background:var(--koyu);border:1px solid var(--cizgi);border-radius:10px;padding:6px 10px;color:inherit;cursor:grab;font-weight:700;font-size:13px}.dn-zc i{font-style:normal;display:grid;place-items:center;min-width:20px;height:20px;border-radius:50%;background:var(--neon);color:#04222b;font-size:11.5px}.dn-zc.haric{opacity:.45}.dn-zc.haric i{background:none;border:1.5px solid #5c7699}
.dn-tk td{vertical-align:top}.dn-hc select{width:100%;margin-top:4px;font-size:12.5px;padding:4px 6px}.dn-hc.sec{outline:2px solid var(--neon);outline-offset:-2px}.dn-ad{background:none;border:0;color:inherit;font:inherit;font-weight:800;cursor:pointer;padding:0;text-align:left}
@media (max-width:900px){.dn-iz{grid-template-columns:1fr}.dn-yan{position:static}.dn-t td:last-child{width:auto}}`;
    document.head.appendChild(s);
  }
  // ---------------------------------------------------------------- rehberlik ve kulüp denetimi
  // Kayıt: aynı denetim:<yıl> belgesinde R (rehberlik) ve K (kulüp) dizileri · ölçütler OÖKY, RPDHY ve SEY maddelerine dayanır
  const RK_R = [["Rehberlik ve Psikolojik Danışma Servisi",[["Servis öğrenci, veli ve öğretmenin kolayca ulaşabileceği konumda, uygun fiziki koşullarda ve gerekli araç-gereçle donatılmıştır; başka amaçla kullanılmamaktadır.","RPDHY 15/2; OÖKY 16/2"],["Öğrencilerin rehberlik ihtiyaçları mayıs ayında test ve test dışı tekniklerle belirlenmiştir (ihtiyaç analizi).","RPDHY 8"],["Okul rehberlik ve psikolojik danışma programı genel, yerel ve özel hedeflere göre hazırlanmış; en geç ekim ayının ilk haftasında e-Rehberlik sistemi üzerinden onaylanmıştır.","RPDHY 10, 18/ğ, 21/4-b-1"],["Rehber öğretmenin haftalık programı e-Rehberlik sistemi üzerinden hazırlanmıştır.","RPDHY 21/4-b-2"],["Okul risk haritası kasım ayında sınıf rehber öğretmenlerinden gelen verilerle oluşturulmuş ve rehberlik ve araştırma merkezine ulaştırılmıştır.","RPDHY 18/m, 21/4-b-3"],["Yürütülen çalışmalar düzenli olarak e-Rehberlik sistemine işlenmektedir; elektronik ortama işlenemeyen çalışmalar dosyalanıp saklanmaktadır.","RPDHY 18/ı, 21/4-b-4"],["Danışan dosyaları gizlilik esasına uygun tutulmakta ve saklanmaktadır.","RPDHY 3/ç, 21/4-b-4"],["Bireyi tanıma teknikleri uygulanmış, değerlendirmeleri raporlaştırılarak öğrencilere ve ilgililere geri bildirim verilmiştir.","RPDHY 21/2-b"],["Bilgi verme, yöneltme ve izleme çalışmaları (eğitsel ve mesleki yönlendirme, tercih dönemleri) yürütülmüştür.","RPDHY 21/2-c, 21/2-ç"],["Bireysel ve grupla psikolojik danışma ile psikoeğitim çalışmaları yapılmaktadır.","RPDHY 11/2, 21/3-a"],["Psikososyal destek, danışmanlık tedbiri ve sevk çalışmaları usulüne uygun yürütülmektedir.","RPDHY 18/n, 21/3-b, 21/3-c"],["Sınıf rehber öğretmenlerine sınıf rehberlik programının hazırlanması ve uygulanmasında müşavirlik yapılmaktadır.","RPDHY 21/4-a"],["Zararlı alışkanlıklar ve şiddetten korunmaya yönelik okul merkezli önleme çalışmaları yapılmaktadır.","OÖKY 17"],["Ders saatinde yürütülen çalışmalarda öğrencinin devamsız görünmemesi için okul yönetimi ve ders öğretmeniyle iş birliği yapılmaktadır.","RPDHY 21/4-d"],["Okul rehberlik ve psikolojik danışma programının etkililiği ders yılı sonunda kanıta dayalı olarak değerlendirilmektedir.","RPDHY 11/3, 21/4-b-5"]]],["Rehberlik ve Psikolojik Danışma Hizmetleri Yürütme Komisyonu",[["Komisyon müdür başkanlığında, müdür yardımcıları, rehber öğretmen, her sınıf düzeyinden sınıf rehber öğretmeni, disiplin kurulu temsilcisi ve okul-aile birliği temsilcisiyle oluşturulmuştur.","RPDHY 16/2, 16/5"],["İlk toplantı öğretmenler kurulundan itibaren en geç bir ay içinde yapılmıştır; komisyon birinci dönem başı, ikinci dönem başı ve ders yılı sonunda toplanmaktadır.","RPDHY 16/6, 16/7"],["Gündem ve toplantı tarihi bir hafta önce yazılı olarak duyurulmaktadır.","RPDHY 16/8"],["Alınan kararlar tutanağa bağlanmış ve okul personeline yazılı olarak duyurulmuştur.","RPDHY 16/9, 16/10"],["Komisyon okulun özel hedeflerine ve okul rehberlik programına görüş bildirmiş, uygulama için önlemleri karara bağlamıştır.","RPDHY 17/a, 17/b"]]]];
  const RK_S = [["Sınıf rehberlik planı en geç ekim ayının ikinci haftasında müdüre onaylatılmış, bir örneği rehberlik servisine verilmiştir.","RPDHY 23/a, 18/j"],["Sınıf rehberlik programı etkinlikleri sınıfta uygulanmaktadır.","RPDHY 23/b"],["Risk altındaki öğrencilere ait veriler kasım ayında rehberlik servisine iletilmiştir.","RPDHY 23/d"],["Öğrenciler ilgi ve yeteneklerine göre kulüplere, seçmeli derslere ve sosyal etkinliklere yöneltilmiştir.","RPDHY 23/g"],["Sınıfla ilgili rehberlik çalışmaları raporu dönem sonunda müdüre sunulmuştur.","RPDHY 23/ı"]];
  const RK_K = [["Kurulum ve planlama",[["Kulüp, öğretmenler kurulu kararıyla kurulmuş; danışman öğretmen görevlendirilmiştir.","SEY 8/1, 4/b"],["Öğrenci Kulübü Sosyal Etkinlik Yıllık Çalışma Planı (EK-7/b) öğrencilerle birlikte hazırlanmış ve müdür onayına sunulmuştur.","SEY 16/g, 14/2-b"],["Plan, sosyal etkinlikler kurulunun planlama ve kararları ile kulübe verilen belirli gün ve haftalarla uyumludur.","SEY 6/5, 18/1-b"],["Kulübe katılan öğrencilerin listesi sosyal etkinlikler kuruluna verilmiştir.","SEY 16/a"],["Kulübe seçilen öğrenciler kulübün amaçları ve çalışmaları hakkında bilgilendirilmiştir.","SEY 8/3, 16/b"],["Üye öğrenciler aralarından kulüp temsilcisini seçmiştir.","SEY 4/e, 17"]]],["Yürütme ve kayıtlar",[["Çalışmalar planlanan şekilde, danışman öğretmenin gözetiminde öğrencilerce yürütülmektedir.","SEY 8/2, 16/ç"],["Çalışmalar öncelikle ders saatleri dışında yapılmaktadır.","SEY 5/3"],["Kulüp karar defteri tutulmaktadır.","SEY 17/1-b, 20"],["Kulüp evrak dosyası ve toplantı tutanakları düzenli tutulmaktadır.","SEY 20"],["Öğrencilerin kulübü, çalışmaları ve belgeleri e-Okul Sosyal Etkinlik Modülüne işlenmiştir.","SEY 8/5, 16/e; OÖKY 80/ö"],["Katılım ve başarı belgeleri (EK-1, EK-2) düzenlenmiş ve modüle işlenmiştir.","SEY 7/3, 16/e"],["Etkinlikler için veli izin belgeleri (EK-5) alınmıştır.","SEY 16/ğ, 10/2-a"],["Kulüp yazışmaları danışman öğretmen koordinasyonunda yürütülmektedir.","SEY 16/f, 17/1-b"]]],["Toplum hizmeti ve dış destek",[["Toplum hizmeti çalışmaları sosyal etkinlikler kurulu kararlarına uygun, gönüllülük esasıyla ve danışman öğretmenin gözetiminde yapılmaktadır.","SEY 9/2, 9/5; OÖKY 115"],["Okul dışından sağlanan destekler kurula bildirilmiş, belgeleri müdür onayına sunulmuştur.","SEY 16/d"],["Gelir-gider iş ve işlemleri okul-aile birliği eliyle yürütülmektedir.","SEY 5/8, 8/6"],["Kulüp yayını varsa Eser İnceleme ve Seçme Kurulundan geçmiş; örnekleri 2 yıl saklanmaktadır.","SEY 12/2"]]]];
  const RK_SEG = [['u', 'Uygun'], ['e', 'Eksik'], ['i', 'İlgili değil']];
  const rkAnahtarlar = (B, harf) => B.flatMap((b, i) => b[1].map((_, j) => harf[i] + (j + 1)));
  const rkSR = s => ((DN.ek.ev.so || {})[s] != null ? DN.ek.ev.so[s] : evProgRehber(s));
  const rkId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const rkTarihB = t => t ? dnTarih(t).replace(/\./g, '/') : '…/…/20….';
  const RK_SR = [["Planlama",[["Sınıf rehberlik planı, okul rehberlik ve psikolojik danışma programı ile sınıf rehberlik programı çerçevesinde hazırlanmış; en geç ekim ayının ikinci haftasında müdüre onaylatılmıştır.","RPDHY 23/a"],["Planın bir örneği rehberlik ve psikolojik danışma servisiyle paylaşılmıştır.","RPDHY 23/a"],["Öğrencilerin rehberlik ihtiyaçları belirlenip okul programına yansıtılmak üzere servise iletilmiştir.","RPDHY 23/c"]]],["Uygulama",[["Plandaki etkinlikler sınıfta zamanında uygulanmaktadır.","RPDHY 23/a, 23/b"],["Haftalık ders çizelgesindeki rehberlik saati rehberlik etkinliklerine ayrılmaktadır.","RPDHY 18/k"],["Okul programının hedeflerine ilişkin etkinliklerde servisle iş birliği yapılmaktadır.","RPDHY 23/ç"],["Uzmanlık gerektirmeyen bireyi tanıma teknikleri uygulanmış, sonuçları servisle paylaşılmıştır.","RPDHY 23/e"],["Öğrenme stili, öğrenme becerileri ve akademik performans çalışmalarında servisle iş birliği yapılmaktadır.","RPDHY 23/h"]]],["Risk, uyum ve yönlendirme",[["Kasım ayında risk altındaki öğrencilere ait veriler servise iletilmiştir.","RPDHY 23/d"],["Risk altında olduğu fark edilen öğrenciler için servis bilgilendirilmiştir.","RPDHY 23/ğ"],["Sınıfa yeni gelen veya uyum güçlüğü yaşayan öğrencilerin uyum sürecinde rehber öğretmenle iş birliği yapılmıştır.","RPDHY 23/f"],["Desteğe ihtiyaç duyan öğrenciler rehberlik servisine yönlendirilmiştir.","RPDHY 23/i"],["Öğrenciler ilgi ve yeteneklerine göre kulüplere, seçmeli derslere ve sosyal etkinliklere yöneltilmiştir.","RPDHY 23/g; SEY 15/a-b"],["Kulüp ve toplum hizmeti bilgileri e-Okul Sosyal Etkinlik Modülüne işlenmiştir.","SEY 15/c-ç"]]],["Raporlama",[["Sınıfla ilgili rehberlik çalışmaları raporu dönem sonunda müdüre sunulmuştur.","RPDHY 23/ı"]]]];
  RK_SR.push(["Özel eğitim ihtiyacı olan öğrenciler (BEP)", [["Sınıfta kaynaştırma/bütünleştirme yoluyla eğitim alan öğrenciler için bireyselleştirilmiş eğitim programının (BEP) hazırlanmasında BEP geliştirme birimiyle iş birliği yapılmıştır.", "OÖKY 10/(1)-f; Özel Eğitim Hizmetleri Yön."], ["BEP'te yer alan amaçlar ve uyarlamalar sınıfın ders öğretmenleriyle paylaşılmış; ölçme ve değerlendirmenin BEP'e göre yapılması için ders öğretmenleriyle iş birliği yapılmaktadır.", "OÖKY 43/(1)-g, 45/(1)-ğ"], ["Öğrencinin sınıfa uyumu ve akranlarıyla etkileşimi için rehberlik servisi ve veliyle iş birliği yapılmaktadır.", "RPDHY 23/f, 23/i"], ["Öğrencinin gelişimi izlenmekte; gerektiğinde BEP'in gözden geçirilmesi için BEP geliştirme birimine bilgi verilmektedir.", "OÖKY 10/(1)-f; Özel Eğitim Hizmetleri Yön."]]]);
  function rkSay(r, tip) {
    const L = tip === 's' ? rkAnahtarlar(RK_SR, 'BCDEF') : rkAnahtarlar(tip === 'r' ? RK_R : RK_K, tip === 'r' ? 'BC' : 'BCD'); let u = 0, e = 0;
    for (const k of L) { if (r.B[k] === 'u') u++; if (r.B[k] === 'e') e++; }
    return { u, e, n: L.length };
  }
  const rkYeniR = (x = {}) => Object.assign({ id: '', yil: egitimYili(), tarih: bugun(), rehber: '', ogrSay: '', yapan: MUDUR, unvan: 'Okul Müdürü', B: {}, Ba: {}, S: {}, guclu: '', eksik: '', takip: '', takipTarih: '' }, x);
  const rkYeniK = (x = {}) => Object.assign({ id: '', yil: egitimYili(), kulup: '', ad: '', danisman: '', temsilci: '', uye: '', tarih: bugun(), yapan: MUDUR, unvan: 'Okul Müdürü', B: {}, Ba: {}, etk: [], guclu: '', eksik: '', takip: '', takipTarih: '' }, x);
  async function rkYukle() {
    if (DN.ek) return; const ek = { ev: {}, se: { kulupler: [], etkinlikler: [] } };
    try { ek.ev = (await oku('evrak:rehber')) || {}; } catch (e) { ek.ev = {}; }
    try { ek.se = Object.assign({ kulupler: [], etkinlikler: [] }, (await oku('sosyal:' + egitimYili())) || {}); } catch (e) { ek.se = { kulupler: [], etkinlikler: [] }; }
    DN.ek = ek;
  }
  function rkSekme(akt) {
    return `<div class="id-satir" style="margin:0 0 12px">${[['liste', 'Ders denetimi'], ['rehber', 'Rehberlik denetimi'], ['srehber', 'Sınıf rehber denetimi'], ['kulup', 'Kulüp denetimi'], ['takvim', 'Denetim takvimi']].map(([k, a]) => `<button class="cip${akt === k ? ' secili' : ''}" data-dnx="${k}">${a}</button>`).join('')}</div>`;
  }
  function rkCiz() {
    if (!['rehber', 'rform', 'kulup', 'kform', 'srehber', 'sform'].includes(DN.ekran)) return false;
    if (!DN.ek) { rkYukle().then(() => dnCiz()); kok.innerHTML = bas('Ders Denetimi') + '<div class="soluk">Yükleniyor…</div>'; return true; }
    if (DN.ekran === 'sform' && DN.r) rkSForm(); else if (DN.ekran === 'srehber') rkSListe(); else if (DN.ekran === 'rform' && DN.r) rkRForm(); else if (DN.ekran === 'kform' && DN.r) rkKForm(); else if (DN.ekran === 'kulup') rkKListe(); else rkRListe();
    return true;
  }
  const rkDonCip = () => [1, 2].map(d => `<button class="cip${DN.don === d ? ' secili' : ''}" data-dndon="${d}">${d}. dönem</button>`).join('');
  function rkRListe() {
    DN.ekran = 'rehber'; const D = (DN.M.R || []).filter(r => dnDonem(r.tarih) === DN.don).sort((a, b) => (b.tarih || '').localeCompare(a.tarih || ''));
    kok.innerHTML = bas('Ders Denetimi', `Rehberlik ve psikolojik danışma hizmetleri denetimi · ${esc(egitimYili())} · yalnız idare görür`, '<button class="birincil" data-dnx="ryeni">+ Yeni rehberlik denetimi</button>') + rkSekme('rehber') +
      `<div class="kart"><div class="id-satir" style="margin-bottom:10px">${rkDonCip()}<span style="flex:1"></span><button class="ikincil" data-dnx="rbos">Boş form yazdır</button></div>
        <div class="soluk kucuk" style="margin-bottom:10px">Ölçütler: Rehberlik ve Psikolojik Danışma Hizmetleri Yönetmeliği (RPDHY) 8, 10, 11, 15–18, 21, 23 ve Ortaöğretim Kurumları Yönetmeliği 16, 17, 78/(4)-h.</div>
        ${D.length ? `<div class="id-kaydir"><table class="ds-tablo"><tr><th>Tarih</th><th>Rehber öğretmen</th><th>Uygun</th><th>Eksik</th><th>Takip</th></tr>
          ${D.map(r => { const s = rkSay(r, 'r'); return `<tr class="dn-sat" data-rkac="r:${esc(r.id)}"><td>${dnTarih(r.tarih)}</td><td><b>${esc(r.rehber || '—')}</b></td><td>${s.u}</td><td>${s.e ? `<b style="color:var(--kirmizi)">${s.e}</b>` : 0}</td><td>${r.takip === 'e' ? dnTarih(r.takipTarih) || 'evet' : r.takip === 'h' ? 'gerekmiyor' : '—'}</td></tr>`; }).join('')}</table></div>`
          : '<div class="soluk">Bu dönemde rehberlik denetimi kaydı yok. "+ Yeni rehberlik denetimi" ile başlayın.</div>'}<div id="idBilgi" class="id-bilgi"></div></div>`;
  }
  const rkSatir = (r, k, m, day) => `<tr><td class="soluk">${k}</td><td>${esc(m)} <span class="soluk kucuk">(${esc(day)})</span></td><td>${dnSeg('rkb', k, r.B[k], RK_SEG)}</td><td><input data-rka="${k}" value="${esc(r.Ba[k] || '')}" placeholder="Açıklama"></td></tr>`;
  const rkBolum = (r, B, harf) => B.map(([ad, L], i) => `<div class="kart"><h3 class="dn-h">${harf[i]}. ${esc(ad)}</h3><table class="dn-t">${L.map(([m, day], j) => rkSatir(r, harf[i] + (j + 1), m, day)).join('')}</table></div>`).join('');
  const rkSonuc = (r, h) => `<div class="kart"><h3 class="dn-h">${h}. Genel değerlendirme</h3><div class="id-form"><label class="genis">Güçlü yönler<textarea rows="3" data-rkf="guclu">${esc(r.guclu)}</textarea></label><label class="genis">Eksikler ve giderilmesi için öneriler (süre)<textarea rows="3" data-rkf="eksik">${esc(r.eksik)}</textarea></label></div>
    <div class="id-satir" style="margin-top:8px">Takip denetimi gerekli mi? ${dnSeg('rkk', 'takip', r.takip, [['e', 'Evet'], ['h', 'Hayır']])}<label style="display:flex;gap:6px;align-items:center">Planlanan tarih <input type="date" data-rkf="takipTarih" value="${esc(r.takipTarih)}"></label></div><div id="idBilgi" class="id-bilgi"></div></div>`;
  const rkIn = (f, et, v, tip = 'text', ek = '') => `<label>${et}<input type="${tip}" data-rkf="${f}" value="${esc(v ?? '')}" ${ek}></label>`;
  function rkRForm() {
    const r = DN.r;
    kok.innerHTML = bas(r.id ? 'Rehberlik denetimi · ' + dnTarih(r.tarih) : 'Yeni rehberlik denetimi', 'Rehberlik ve psikolojik danışma hizmetleri denetim formu', `<button class="birincil" data-dnx="rkaydet">Kaydet</button><button class="ikincil" data-dnx="ryazdir">Formu yazdır (2 nüsha)</button>${r.id ? '<button class="bag" style="color:var(--kirmizi)" data-dnx="rsil">Sil</button>' : ''}<button class="ikincil" data-dnx="rehber">Listeye dön</button>`) +
      `<div class="kart"><h3 class="dn-h">A. Genel bilgiler</h3><div class="id-form">${rkIn('tarih', 'Denetim tarihi', r.tarih, 'date')}${rkIn('rehber', 'Rehber öğretmen(ler)', r.rehber, 'text', 'list="rkOgrL" autocomplete="off"')}<datalist id="rkOgrL">${ogretmenler().map(o => `<option value="${esc(o.ad)}">`).join('')}</datalist>
        ${rkIn('ogrSay', 'Öğrenci sayısı / rehber öğretmen başına', r.ogrSay)}${rkIn('yapan', 'Denetimi yapan', r.yapan)}${rkIn('unvan', 'Unvanı', r.unvan)}</div><div class="soluk kucuk" style="margin-top:8px">Her ölçüt için Uygun / Eksik / İlgili değil seçin; parantezdeki madde ölçütün dayanağıdır.</div></div>
      ${rkBolum(r, RK_R, 'BC')}
      ${rkSonuc(r, 'D')}`;
  }
  function rkEtk(r) {
    if (!r.kulup) return r.etk || [];
    return DN.ek.se.etkinlikler.filter(e => e.kulup === r.kulup && (!r.tarih || !e.tarih || e.tarih <= r.tarih)).sort((a, b) => (a.tarih || '').localeCompare(b.tarih || '')).map(e => ({ tarih: e.tarih || '', ad: e.ad || '', n: (e.ogrenciler || []).length }));
  }
  function rkKListe() {
    DN.ekran = 'kulup'; const KL = DN.ek.se.kulupler || [], D = (DN.M.K || []).filter(r => dnDonem(r.tarih) === DN.don);
    const son = id => D.filter(r => r.kulup === id).sort((a, b) => (b.tarih || '').localeCompare(a.tarih || ''))[0];
    const disari = D.filter(r => !r.kulup || !KL.some(k => k.id === r.kulup)), den = new Set(D.map(r => r.kulup).filter(Boolean));
    const sat = (ad, dan, uye, r, kid) => { const s = r ? rkSay(r, 'k') : null; return `<tr><td><b>${esc(ad)}</b></td><td>${esc(dan || '—')}</td><td>${uye}</td><td>${r ? dnTarih(r.tarih) : '<span class="soluk">denetlenmedi</span>'}</td><td>${s ? (s.e ? `<b style="color:var(--kirmizi)">${s.e}</b>` : 0) : '—'}</td><td>${r ? (r.takip === 'e' ? dnTarih(r.takipTarih) || 'evet' : r.takip === 'h' ? 'gerekmiyor' : '—') : '—'}</td>
      <td style="white-space:nowrap">${r ? `<button class="ikincil" data-rkac="k:${esc(r.id)}">Aç</button> ` : ''}${kid ? `<button class="ikincil" data-rkyk="${esc(kid)}">${r ? 'Yeni denetim' : 'Denetle'}</button>` : ''}</td></tr>`; };
    kok.innerHTML = bas('Ders Denetimi', `Öğrenci kulübü denetimi · ${esc(egitimYili())} · yalnız idare görür`, '<button class="ikincil" data-dnx="kyeni">+ Listede olmayan kulüp</button>') + rkSekme('kulup') +
      `<div class="kart"><div class="id-satir" style="margin-bottom:10px">${rkDonCip()}<span style="flex:1"></span><button class="ikincil" data-dnx="kbos">Boş form yazdır</button><button class="ikincil" data-dnx="kozet">Dönem özeti</button></div>
        <div class="id-say"><div><b>${den.size} / ${KL.length}</b><span>kulüp denetlendi</span></div><div><b>${D.reduce((t, r) => t + rkSay(r, 'k').e, 0)}</b><span>eksik bulunan ölçüt</span></div><div><b>${D.filter(r => r.takip === 'e').length}</b><span>takip denetimi planlandı</span></div></div>
        <div class="soluk kucuk" style="margin:8px 0">Kulüp, danışman öğretmen, temsilci, üye sayısı ve etkinlikler Sosyal Etkinlikler bölümünden gelir. Ölçütler: Sosyal Etkinlikler Yönetmeliği (SEY) ve Ortaöğretim Kurumları Yönetmeliği 18, 78/(4)-m, 80/(1)-ö, 86/(1)-d.</div>
        ${KL.length || disari.length ? `<div class="id-kaydir"><table class="ds-tablo"><tr><th>Kulüp</th><th>Danışman</th><th>Üye</th><th>Son denetim</th><th>Eksik</th><th>Takip</th><th></th></tr>
          ${KL.map(k => sat(k.ad, (k.danisman || []).join(', '), (k.uyeler || []).length, son(k.id), k.id)).join('')}${disari.map(r => sat(r.ad, r.danisman, r.uye || '—', r, '')).join('')}</table></div>`
          : '<div class="soluk">Sosyal Etkinlikler bölümünde kulüp tanımlı değil. Kulüpleri orada ekleyin ya da "+ Listede olmayan kulüp" ile denetime başlayın.</div>'}<div id="idBilgi" class="id-bilgi"></div></div>`;
  }
  function rkKForm() {
    const r = DN.r, E = rkEtk(r);
    kok.innerHTML = bas(r.ad ? 'Kulüp denetimi · ' + r.ad : 'Yeni kulüp denetimi', 'Öğrenci kulübü denetim formu', `<button class="birincil" data-dnx="kkaydet">Kaydet</button><button class="ikincil" data-dnx="kyazdir">Formu yazdır (2 nüsha)</button>${r.id ? '<button class="bag" style="color:var(--kirmizi)" data-dnx="ksil">Sil</button>' : ''}<button class="ikincil" data-dnx="kulup">Listeye dön</button>`) +
      `<div class="kart"><h3 class="dn-h">A. Kulüp bilgileri</h3><div class="id-form">${rkIn('ad', 'Kulübün adı', r.ad)}${rkIn('danisman', 'Danışman öğretmen(ler)', r.danisman)}${rkIn('temsilci', 'Kulüp temsilcisi', r.temsilci)}${rkIn('uye', 'Üye sayısı', r.uye, 'number', 'min="0"')}
        ${rkIn('tarih', 'Denetim tarihi', r.tarih, 'date')}${rkIn('yapan', 'Denetimi yapan', r.yapan)}${rkIn('unvan', 'Unvanı', r.unvan)}</div><div class="soluk kucuk" style="margin-top:8px">Her ölçüt için Uygun / Eksik / İlgili değil seçin; parantezdeki madde ölçütün dayanağıdır.</div></div>
      ${rkBolum(r, RK_K, 'BCD')}
      <div class="kart"><h3 class="dn-h">E. Yapılan etkinlikler <span class="soluk kucuk">(Sosyal Etkinlikler bölümünden)</span></h3>${E.length ? `<table class="dn-t"><tr><td><b>Tarih</b></td><td><b>Etkinlik</b></td><td><b>Katılan öğrenci</b></td></tr>${E.map(e => `<tr><td>${dnTarih(e.tarih)}</td><td>${esc(e.ad)}</td><td>${e.n}</td></tr>`).join('')}</table>` : '<div class="soluk">Bu kulübe bağlı kayıtlı etkinlik yok.</div>'}</div>
      ${rkSonuc(r, 'F')}`;
  }
  function rkGirdi(ev) {
    if (!['rform', 'kform', 'sform'].includes(DN.ekran) || !DN.r) return false; const t = ev.target, d = t.dataset || {}, r = DN.r;
    if (d.rkf) { r[d.rkf] = t.value; DN.degisti = true; }
    if (d.rka) { r.Ba[d.rka] = t.value; DN.degisti = true; }
    if (d.rksr) { const x = r.S[d.rksr] = r.S[d.rksr] || { d: {} }; x.ad = t.value; DN.degisti = true; }
    return true;
  }
  async function rkKaydetKayit(dizi, tip) {
    const r = DN.r; if (!r.tarih) { uyar('Denetim tarihini girin.'); return; } if (tip === 'k' && !String(r.ad || '').trim()) { uyar('Kulübün adını yazın.'); return; }
    if (rkSay(r, tip).e && !(r.takip === 'h' || (r.takip === 'e' && r.takipTarih))) { uyar('Eksik bulunan ölçüt var. Takip denetimi gerekli mi seçin; "Evet" ise planlanan tarihi girin.'); return; }
    if (tip === 'k') r.etk = rkEtk(r);
    if (!r.id) r.id = rkId(); r.guncel = new Date().toISOString();
    const L = DN.M[dizi] = DN.M[dizi] || [], eski = L.slice(), i = L.findIndex(z => z.id === r.id), kopya = JSON.parse(JSON.stringify(r));
    if (i < 0) L.push(kopya); else L[i] = kopya;
    if (await dnKaydet()) { dnCiz(); bilgi('Kaydedildi.', 'yesil'); } else DN.M[dizi] = eski;
  }
  async function rkTik(ev) {
    const b = ev.target.closest('button, tr[data-rkac]'); if (!b) return false; const d = b.dataset, r = DN.r;
    if (d.rkb && r) { r.B[d.rkb] = r.B[d.rkb] === d.v ? '' : d.v; dnSecGoster('rkb', d.rkb, r.B[d.rkb]); DN.degisti = true; return true; }
    if (d.rks && r) { const [s, n] = d.rks.split('|'), x = r.S[s] = r.S[s] || { d: {} }; if (x.ad == null) x.ad = rkSR(s); x.d = x.d || {}; x.d[n] = x.d[n] === d.v ? '' : d.v; dnSecGoster('rks', d.rks, x.d[n]); DN.degisti = true; return true; }
    if (d.rkk && r) { r[d.rkk] = r[d.rkk] === d.v ? '' : d.v; dnSecGoster('rkk', d.rkk, r[d.rkk]); DN.degisti = true; return true; }
    if (d.rkac && d.rkac.startsWith('s:')) { const x = (DN.M.SR || []).find(z => z.id === d.rkac.slice(2)); if (!x) return true;
      DN.r = JSON.parse(JSON.stringify(rkYeniS(x))); DN.ekran = 'sform'; DN.degisti = false; dnCiz(); window.scrollTo(0, 0); return true; }
    if (d.rksy) { const s = d.rksy; DN.r = rkYeniS({ sinif: s, ogr: rkSR(s) || '', ogrSay: String(OGR.filter(o => o.sinif === s).length || '') }); DN.ekran = 'sform'; DN.degisti = false; dnCiz(); window.scrollTo(0, 0); return true; }
    if (d.rkac) { const [t, id] = d.rkac.split(':'), x = (DN.M[t === 'r' ? 'R' : 'K'] || []).find(z => z.id === id); if (!x) return true;
      DN.r = JSON.parse(JSON.stringify(t === 'r' ? rkYeniR(x) : rkYeniK(x))); DN.ekran = t === 'r' ? 'rform' : 'kform'; DN.degisti = false; dnCiz(); window.scrollTo(0, 0); return true; }
    if (d.rkyk) { const k = (DN.ek.se.kulupler || []).find(z => z.id === d.rkyk); if (!k) return true; const te = k.temsilci ? OGR.find(o => String(o.no) === String(k.temsilci)) : null;
      DN.r = rkYeniK({ kulup: k.id, ad: k.ad, danisman: (k.danisman || []).join(', '), temsilci: te ? `${te.ad} (${te.sinif})` : String(k.temsilci || ''), uye: String((k.uyeler || []).length) }); DN.ekran = 'kform'; DN.degisti = false; dnCiz(); window.scrollTo(0, 0); return true; }
    const x = d.dnx; if (!x) return false;
    if (x === 'rehber' || x === 'kulup' || x === 'srehber') { if (DN.degisti && !await onayla('Kaydedilmemiş değişiklikler var. Kaydetmeden çıkılsın mı?')) return true; if (DN.degisti && DN.ekran === 'takvim') DN.M = null;
      if (!DN.M) { await denetim(); } DN.ekran = x; DN.r = null; DN.degisti = false; DN.sec = null; DN.ek = null; dnCiz(); window.scrollTo(0, 0); return true; }
    if (x === 'ryeni') { DN.r = rkYeniR(); DN.ekran = 'rform'; DN.degisti = false; dnCiz(); return true; }
    if (x === 'kyeni') { DN.r = rkYeniK(); DN.ekran = 'kform'; DN.degisti = false; dnCiz(); return true; }
    if (x === 'rkaydet' && r) { await rkKaydetKayit('R', 'r'); return true; }
    if (x === 'kkaydet' && r) { await rkKaydetKayit('K', 'k'); return true; }
    if ((x === 'rsil' || x === 'ksil') && r && r.id) { const dz = x === 'rsil' ? 'R' : 'K'; if (!await onayla(`${dnTarih(r.tarih)} tarihli ${x === 'rsil' ? 'rehberlik' : (r.ad || 'kulüp')} denetim kaydı silinsin mi?`)) return true;
      const eski = DN.M[dz].slice(); DN.M[dz] = DN.M[dz].filter(z => z.id !== r.id); if (await dnKaydet()) { DN.ekran = dz === 'R' ? 'rehber' : 'kulup'; DN.r = null; dnCiz(); } else DN.M[dz] = eski; return true; }
    if (x === 'ryazdir' && r) { C.belgeOnizle(rkRBelge(r, 2), 'Rehberlik Denetim Formu'); return true; }
    if (x === 'rbos') { C.belgeOnizle(rkRBelge(null, 1), 'Rehberlik Denetim Formu (boş)'); return true; }
    if (x === 'kyazdir' && r) { C.belgeOnizle(rkKBelge(r, 2), 'Kulüp Denetim Formu · ' + (r.ad || '')); return true; }
    if (x === 'kbos') { C.belgeOnizle(rkKBelge(null, 1), 'Kulüp Denetim Formu (boş)'); return true; }
    if (x === 'skaydet' && r) { await rkKaydetKayit('SR', 's'); return true; }
    if (x === 'ssil' && r && r.id) { if (!await onayla(`${r.sinif} sınıfının ${dnTarih(r.tarih)} tarihli sınıf rehber öğretmeni denetim kaydı silinsin mi?`)) return true;
      const eski = DN.M.SR.slice(); DN.M.SR = DN.M.SR.filter(z => z.id !== r.id); if (await dnKaydet()) { DN.ekran = 'srehber'; DN.r = null; dnCiz(); } else DN.M.SR = eski; return true; }
    if (x === 'syazdir' && r) { C.belgeOnizle(rkSBelge(r, 2), 'Sınıf Rehber Öğretmeni Denetim Formu · ' + (r.sinif || '')); return true; }
    if (x === 'sbos') { C.belgeOnizle(rkSBelge(null, 1), 'Sınıf Rehber Öğretmeni Denetim Formu (boş)'); return true; }
    if (x === 'sozet') { C.belgeOnizle(rkSOzet(), `Sınıf Rehber Öğretmeni Denetimi ${DN.don}. Dönem Özeti`); return true; }
    if (x === 'kozet') { C.belgeOnizle(rkKOzet(), `Kulüp Denetimi ${DN.don}. Dönem Özeti`); return true; }
    return false;
  }
  const rkKutu = v => ['u', 'e', 'i'].map(k => `<td class="o">${dnKut(v === k)}</td>`).join('');
  const rkTablo = (r, B, harf) => B.map(([ad, L], i) => `<div class="${L.length <= 8 ? 'blok' : ''}"><h2>${harf[i]}. ${esc(ad)}</h2><table><tr><th style="width:8mm">No</th><th>Denetim ölçütü</th><th class="o">U</th><th class="o">E</th><th class="o">İD</th><th style="width:30mm">Açıklama</th><th style="width:21mm">Dayanak</th></tr>
    ${L.map(([m, day], j) => { const k = harf[i] + (j + 1); return `<tr><td>${k}</td><td>${esc(m)}</td>${rkKutu(r.B[k])}<td>${esc(r.Ba[k] || '')}</td><td class="k">${esc(day)}</td></tr>`; }).join('')}</table></div>`).join('');
  const rkSonucB = (r, h) => `<h2>${h}. Genel Değerlendirme</h2><p>Güçlü yönler:</p>${dnSat(2, r.guclu)}<p>Eksikler ve giderilmesi için öneriler (süre):</p>${dnSat(2, r.eksik)}
    <p>Takip denetimi gerekli mi? ${dnKut(r.takip === 'e')} Evet (planlanan tarih: ${rkTarihB(r.takipTarih)}) &nbsp; ${dnKut(r.takip === 'h')} Hayır</p>`;
  const rkImza = (sol, solAd, r, sag = 'Denetimi Yapan') => `<table class="imza"><tr><td><b>${sol}</b></td><td><b>${sag}</b></td></tr><tr><td>Adı Soyadı: ${esc(solAd) || '…………………'}</td><td>Adı Soyadı: ${esc(r.yapan) || '…………………'}</td></tr>
    <tr><td></td><td>Unvanı: ${esc(r.unvan) || '…………………'}</td></tr><tr><td>Tarih: …/…/20….</td><td>Tarih: …/…/20….</td></tr><tr><td style="height:12mm">İmza:</td><td>İmza:</td></tr></table>`;
  function rkRBelge(r, nusha) {
    const bos = !r; r = r || rkYeniR({ tarih: '', yapan: '', unvan: '' }); const yil = (r.yil || egitimYili()).replace('-', ' – '), don = r.tarih ? dnDonem(r.tarih) : '…..';
    const sat = (a, b) => `<tr><th style="width:38%">${a}</th><td>${b}</td></tr>`;
    const tek = `<div class="ust">ÜMRANİYE MERKEZ ANADOLU LİSESİ MÜDÜRLÜĞÜ<br>REHBERLİK VE PSİKOLOJİK DANIŞMA HİZMETLERİ DENETİM FORMU</div>
      <h2>A. Genel Bilgiler</h2><table>${sat('Eğitim-Öğretim Yılı / Dönem', `${esc(yil)} / ${don} . Dönem`)}${sat('Denetim Tarihi', rkTarihB(r.tarih))}${sat('Rehber Öğretmen(ler)', esc(r.rehber))}${sat('Öğrenci Sayısı / Rehber Öğretmen Başına', esc(r.ogrSay))}${sat('Denetimi Yapan', esc([r.yapan, r.unvan].filter(Boolean).join(', ')))}</table>
      <p class="k">U: Uygun · E: Eksik · İD: İlgili değil. Dayanaklar: Ortaöğretim Kurumları Yönetmeliği (OÖKY) 16, 17, 78/(4)-h; Rehberlik ve Psikolojik Danışma Hizmetleri Yönetmeliği (RPDHY).</p>
      ${rkTablo(r, RK_R, 'BC')}
      <div class="blok">${rkSonucB(r, 'D')}<h2>E. İmzalar</h2>${rkImza('Rehber Öğretmen', r.rehber, r)}
      <p class="k">Bu form iki nüsha düzenlenir; bir nüshası rehberlik servisine verilir, diğeri okul müdürlüğünde saklanır.</p></div>`;
    return dnResmi('Rehberlik Denetim Formu', Array.from({ length: nusha }, (_, i) => `<div class="${i ? 'nu' : ''}">${tek}</div>`).join(''));
  }
  function rkKBelge(r, nusha) {
    r = r || rkYeniK({ tarih: '', yapan: '', unvan: '' }); const yil = (r.yil || egitimYili()).replace('-', ' – '), don = r.tarih ? dnDonem(r.tarih) : '…..', E = r.id ? (r.etk || []) : rkEtk(r);
    const sat = (a, b) => `<tr><th style="width:38%">${a}</th><td>${b}</td></tr>`;
    const tek = `<div class="ust">ÜMRANİYE MERKEZ ANADOLU LİSESİ MÜDÜRLÜĞÜ<br>ÖĞRENCİ KULÜBÜ DENETİM FORMU</div>
      <h2>A. Kulüp Bilgileri</h2><table>${sat('Eğitim-Öğretim Yılı / Dönem', `${esc(yil)} / ${don} . Dönem`)}${sat('Kulübün Adı', esc(r.ad))}${sat('Danışman Öğretmen(ler)', esc(r.danisman))}${sat('Kulüp Temsilcisi', esc(r.temsilci))}${sat('Üye Sayısı', esc(r.uye))}${sat('Denetim Tarihi', rkTarihB(r.tarih))}${sat('Denetimi Yapan', esc([r.yapan, r.unvan].filter(Boolean).join(', ')))}</table>
      <p class="k">U: Uygun · E: Eksik · İD: İlgili değil. Dayanaklar: Ortaöğretim Kurumları Yönetmeliği (OÖKY) 18, 78/(4)-m, 80/(1)-ö, 86/(1)-d; MEB Eğitim Kurumları Sosyal Etkinlikler Yönetmeliği (SEY).</p>
      ${rkTablo(r, RK_K, 'BCD')}
      <h2>E. Yapılan Etkinlikler</h2><table><tr><th style="width:22mm">Tarih</th><th>Etkinlik</th><th style="width:24mm">Katılan öğrenci</th><th style="width:44mm">Kanıt (tutanak / fotoğraf / modül)</th></tr>
        ${(E.length ? E : [{}, {}, {}]).map(e => `<tr><td>${e.tarih ? dnTarih(e.tarih) : '&nbsp;'}</td><td>${esc(e.ad || '')}</td><td>${e.n != null ? e.n : ''}</td><td></td></tr>`).join('')}</table>
      <div class="blok">${rkSonucB(r, 'F')}<h2>G. İmzalar</h2>${rkImza('Danışman Öğretmen', r.danisman, r)}
      <p class="k">Bu form iki nüsha düzenlenir; bir nüshası danışman öğretmene verilir, diğeri okul müdürlüğünde saklanır.</p></div>`;
    return dnResmi('Kulüp Denetim Formu', Array.from({ length: nusha }, (_, i) => `<div class="${i ? 'nu' : ''}">${tek}</div>`).join(''));
  }
  const rkYeniS = (x = {}) => Object.assign({ id: '', yil: egitimYili(), sinif: '', ogr: '', ogrSay: '', tarih: bugun(), yapan: MUDUR, unvan: 'Okul Müdürü', B: {}, Ba: {}, guclu: '', eksik: '', takip: '', takipTarih: '' }, x);
  function rkSListe() {
    DN.ekran = 'srehber'; const SL = evSiniflar(), D = (DN.M.SR || []).filter(r => dnDonem(r.tarih) === DN.don);
    const son = s => D.filter(r => r.sinif === s).sort((a, b) => (b.tarih || '').localeCompare(a.tarih || ''))[0];
    const den = new Set(D.map(r => r.sinif));
    kok.innerHTML = bas('Ders Denetimi', `Sınıf rehber öğretmeni denetimi · ${esc(egitimYili())} · yalnız idare görür`) + rkSekme('srehber') +
      `<div class="kart"><div class="id-satir" style="margin-bottom:10px">${rkDonCip()}<span style="flex:1"></span><button class="ikincil" data-dnx="sbos">Boş form yazdır</button><button class="ikincil" data-dnx="sozet">Dönem özeti</button></div>
        <div class="id-say"><div><b>${den.size} / ${SL.length}</b><span>sınıf denetlendi</span></div><div><b>${D.reduce((t, r) => t + rkSay(r, 's').e, 0)}</b><span>eksik bulunan ölçüt</span></div><div><b>${D.filter(r => r.takip === 'e').length}</b><span>takip denetimi planlandı</span></div></div>
        <div class="soluk kucuk" style="margin:8px 0">Sınıf rehber öğretmeni Evraklar bölümündeki sınıf rehberlik listesinden, yoksa ders programından gelir. Ölçütler: Rehberlik ve Psikolojik Danışma Hizmetleri Yönetmeliği (RPDHY) 23 ve 18/k, Sosyal Etkinlikler Yönetmeliği (SEY) 15, Ortaöğretim Kurumları Yönetmeliği 10/(1)-f, 43/(1)-g, 45/(1)-ğ, 86/(1)-e; Özel Eğitim Hizmetleri Yönetmeliği.</div>
        ${SL.length ? `<div class="id-kaydir"><table class="ds-tablo"><tr><th>Sınıf</th><th>Sınıf rehber öğretmeni</th><th>Son denetim</th><th>Eksik</th><th>Takip</th><th></th></tr>
          ${SL.map(s => { const r = son(s), x = r ? rkSay(r, 's') : null; return `<tr><td><b>${esc(s)}</b></td><td>${esc((r && r.ogr) || rkSR(s) || '—')}</td><td>${r ? dnTarih(r.tarih) : '<span class="soluk">denetlenmedi</span>'}</td><td>${x ? (x.e ? `<b style="color:var(--kirmizi)">${x.e}</b>` : 0) : '—'}</td>
            <td>${r ? (r.takip === 'e' ? dnTarih(r.takipTarih) || 'evet' : r.takip === 'h' ? 'gerekmiyor' : '—') : '—'}</td><td style="white-space:nowrap">${r ? `<button class="ikincil" data-rkac="s:${esc(r.id)}">Aç</button> ` : ''}<button class="ikincil" data-rksy="${esc(s)}">${r ? 'Yeni denetim' : 'Denetle'}</button></td></tr>`; }).join('')}</table></div>`
          : '<div class="soluk">Sınıf listesi bulunamadı.</div>'}<div id="idBilgi" class="id-bilgi"></div></div>`;
  }
  function rkSForm() {
    const r = DN.r;
    kok.innerHTML = bas(`Sınıf rehber öğretmeni denetimi · ${r.sinif}`, 'Sınıf rehber öğretmeni denetim formu', `<button class="birincil" data-dnx="skaydet">Kaydet</button><button class="ikincil" data-dnx="syazdir">Formu yazdır (2 nüsha)</button>${r.id ? '<button class="bag" style="color:var(--kirmizi)" data-dnx="ssil">Sil</button>' : ''}<button class="ikincil" data-dnx="srehber">Listeye dön</button>`) +
      `<div class="kart"><h3 class="dn-h">A. Genel bilgiler</h3><div class="id-form">${rkIn('sinif', 'Sınıf / şube', r.sinif, 'text', 'readonly')}${rkIn('ogr', 'Sınıf rehber öğretmeni', r.ogr, 'text', 'list="rkOgrL" autocomplete="off"')}<datalist id="rkOgrL">${ogretmenler().map(o => `<option value="${esc(o.ad)}">`).join('')}</datalist>
        ${rkIn('ogrSay', 'Öğrenci sayısı', r.ogrSay, 'number', 'min="0"')}${rkIn('tarih', 'Denetim tarihi', r.tarih, 'date')}${rkIn('yapan', 'İncelemeyi yapan', r.yapan)}${rkIn('unvan', 'Unvanı', r.unvan)}</div>
        <div class="soluk kucuk" style="margin-top:8px">Her ölçüt için Uygun / Eksik / İlgili değil seçin; açıklamaya incelenen kanıtı (plan, e-Rehberlik kaydı, risk formu, rapor) yazın. Parantezdeki madde ölçütün dayanağıdır.</div></div>
      ${rkBolum(r, RK_SR, 'BCDEF')}<div class="soluk kucuk" style="margin:-4px 0 12px">Sınıfta BEP'li öğrenci yoksa F bölümündeki ölçütler "İlgili değil" işaretlenir. Formda öğrenci adı ve BEP'li öğrenci sayısı yer almaz.</div>${rkSonuc(r, 'G')}`;
  }
  function rkSBelge(r, nusha) {
    r = r || rkYeniS({ tarih: '', yapan: '', unvan: '' }); const yil = (r.yil || egitimYili()).replace('-', ' – '), don = r.tarih ? dnDonem(r.tarih) : '…..';
    const sat = (a, b) => `<tr><th style="width:38%">${a}</th><td>${b}</td></tr>`;
    const tek = `<div class="ust">ÜMRANİYE MERKEZ ANADOLU LİSESİ MÜDÜRLÜĞÜ<br>SINIF REHBER ÖĞRETMENİ DENETİM FORMU</div>
      <h2>A. Genel Bilgiler</h2><table>${sat('Eğitim-Öğretim Yılı / Dönem', `${esc(yil)} / ${don} . Dönem`)}${sat('Sınıf / Şube', esc(r.sinif))}${sat('Sınıf Rehber Öğretmeni', esc(r.ogr))}${sat('Öğrenci Sayısı', esc(r.ogrSay))}${sat('Denetim Tarihi', rkTarihB(r.tarih))}${sat('İncelemeyi Yapan', esc([r.yapan, r.unvan].filter(Boolean).join(', ')))}</table>
      <p class="k">U: Uygun · E: Eksik · İD: İlgili değil. Dayanaklar: Ortaöğretim Kurumları Yönetmeliği (OÖKY) 10/(1)-f, 43/(1)-g, 45/(1)-ğ, 86/(1)-e; Rehberlik ve Psikolojik Danışma Hizmetleri Yönetmeliği (RPDHY) 23; Sosyal Etkinlikler Yönetmeliği (SEY) 15; Özel Eğitim Hizmetleri Yönetmeliği.</p>
      ${rkTablo(r, RK_SR, 'BCDEF')}<p class="k">Sınıfta BEP'li öğrenci yoksa F bölümündeki ölçütler “İlgili değil” işaretlenir. Formda öğrenci adı ve BEP'li öğrenci sayısı yer almaz.</p>
      <div class="blok">${rkSonucB(r, 'G')}<h2>H. İmzalar</h2>${rkImza('Sınıf Rehber Öğretmeni', r.ogr, r, 'İncelemeyi Yapan')}
      <p class="k">Bu form iki nüsha düzenlenir; bir nüshası sınıf rehber öğretmenine verilir, diğeri okul müdürlüğünde saklanır.</p></div>`;
    return dnResmi('Sınıf Rehber Öğretmeni Denetim Formu', Array.from({ length: nusha }, (_, i) => `<div class="${i ? 'nu' : ''}">${tek}</div>`).join(''));
  }
  function rkSOzet() {
    const D = (DN.M.SR || []).filter(r => dnDonem(r.tarih) === DN.don), son = s => D.filter(r => r.sinif === s).sort((a, b) => (b.tarih || '').localeCompare(a.tarih || ''))[0], SL = evSiniflar();
    return dnResmi('Sınıf Rehber Öğretmeni Denetimi Dönem Özeti', `<div class="ust">ÜMRANİYE MERKEZ ANADOLU LİSESİ MÜDÜRLÜĞÜ<br>SINIF REHBER ÖĞRETMENİ DENETİMİ · ${esc(egitimYili().replace('-', ' – '))} ${DN.don}. DÖNEM ÖZETİ</div>
      <table><tr><th style="width:14mm">Sınıf</th><th>Sınıf rehber öğretmeni</th><th style="width:22mm">Denetim tarihi</th><th class="o" style="width:12mm">Uygun</th><th class="o" style="width:12mm">Eksik</th><th style="width:26mm">Takip</th></tr>
      ${SL.map(s => { const r = son(s), x = r ? rkSay(r, 's') : null; return `<tr><td>${esc(s)}</td><td>${esc(r ? r.ogr : rkSR(s))}</td><td>${r ? dnTarih(r.tarih) : 'denetlenmedi'}</td><td class="o">${x ? x.u : ''}</td><td class="o">${x ? x.e : ''}</td><td>${r ? (r.takip === 'e' ? rkTarihB(r.takipTarih) : r.takip === 'h' ? 'Gerekmiyor' : '') : ''}</td></tr>`; }).join('')}</table>
      <p>Denetlenen sınıf: ${SL.filter(s => son(s)).length} / ${SL.length}</p><table class="imza" style="margin-top:6mm"><tr><td></td><td>${esc(MUDUR)}<br>Okul Müdürü<br><br>İmza</td></tr></table>`);
  }
  function rkKOzet() {
    const KL = DN.ek.se.kulupler || [], D = (DN.M.K || []).filter(r => dnDonem(r.tarih) === DN.don);
    const son = id => D.filter(r => r.kulup === id).sort((a, b) => (b.tarih || '').localeCompare(a.tarih || ''))[0];
    const S = KL.map(k => ({ ad: k.ad, dan: (k.danisman || []).join(', '), r: son(k.id) })).concat(D.filter(r => !r.kulup || !KL.some(k => k.id === r.kulup)).map(r => ({ ad: r.ad, dan: r.danisman, r })));
    return dnResmi('Kulüp Denetimi Dönem Özeti', `<div class="ust">ÜMRANİYE MERKEZ ANADOLU LİSESİ MÜDÜRLÜĞÜ<br>ÖĞRENCİ KULÜPLERİ DENETİMİ · ${esc(egitimYili().replace('-', ' – '))} ${DN.don}. DÖNEM ÖZETİ</div>
      <table><tr><th style="width:8mm">#</th><th>Kulüp</th><th>Danışman öğretmen</th><th style="width:22mm">Denetim tarihi</th><th class="o" style="width:12mm">Uygun</th><th class="o" style="width:12mm">Eksik</th><th style="width:26mm">Takip</th></tr>
      ${S.map((x, i) => { const s = x.r ? rkSay(x.r, 'k') : null; return `<tr><td>${i + 1}</td><td>${esc(x.ad)}</td><td>${esc(x.dan)}</td><td>${x.r ? dnTarih(x.r.tarih) : 'denetlenmedi'}</td><td class="o">${s ? s.u : ''}</td><td class="o">${s ? s.e : ''}</td><td>${x.r ? (x.r.takip === 'e' ? rkTarihB(x.r.takipTarih) : x.r.takip === 'h' ? 'Gerekmiyor' : '') : ''}</td></tr>`; }).join('')}</table>
      <p>Denetlenen kulüp: ${S.filter(x => x.r).length} / ${S.length}</p><table class="imza" style="margin-top:6mm"><tr><td></td><td>${esc(MUDUR)}<br>Okul Müdürü<br><br>İmza</td></tr></table>`);
  }
  // ---------------------------------------------------------------- yönlendirme
  let aktif = null;
  const degisti = () => ({ sorumluluk: SB.degisti, telafi: TF.degisti, kurul: KR.degisti, sinifOlustur: SO.degisti, veli: VT.degisti, sok: SK.degisti, evrak: EV.degisti, zumre: ZM.degisti, devam: DV.degisti, dyk: DY.degisti, dilek: DL.degisti, video: false, site: SI.degisti, evde: EE.degisti, sosyal: SE.degisti, turnuva: false, tahliye: false, ariza: LM.degisti, kutuphane: LM.degisti, ziyaretci: LM.degisti, demirbas: LM.degisti, mezun: LM.degisti, denetim: DN.degisti }[aktif]);
  // ---------------------------------------------------------------- 10 Aralık 2026: Öğrenci sorumluları
  // Turnuva / yarışma düzenleyen öğrencilere tahta şifresi: tahtada Okul › Öğrenci Sorumlu'dan oyuncu kaydeder, "Kayıt bitti · Eşleştir" ile takvim çıkar.
  // Atlas yalnız eşleştirir (maç sonuçları tutulmaz). Veri sunucuda (SQL 20261210140000_umal_sorumlu_ogrenci.sql).
  const SR = { L: null, ac: {}, yeni: null };
  const srRpc = async (ad, p) => { const { data, error } = await C.sb.rpc(ad, p || {}); if (error) throw error; return data; };
  const srGun = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  const srTarih = s => { const d = new Date(s + 'T12:00'); return `${d.getDate()} ${d.toLocaleDateString(tr, { month: 'long' })} ${srGun[d.getDay()]}`; };
  async function sorumluOgr() {
    try { SR.L = await srRpc('umal_sorumlu_liste'); }
    catch (e) { kok.innerHTML = bas('Öğrenci Sorumluları') + `<div class="kart"><b>Sistem henüz kurulmamış.</b><div class="soluk" style="margin-top:6px">Supabase → SQL Editor'de <code>20261210140000_umal_sorumlu_ogrenci.sql</code> çalıştırılmalı. (${esc(e.message || e)})</div></div>`; return; }
    const o_ = p => `${esc(p.ad)}${p.sinif ? ` <span class="soluk">(${esc(p.sinif)})</span>` : ''}`;
    kok.innerHTML = bas('Öğrenci Sorumluları', 'turnuva ve yarışma düzenleyen öğrenciler · tahtada Okul › Öğrenci Sorumlu', '<button class="ikincil" data-srx="yenile">Yenile</button>') +
      (SR.yeni ? `<div class="kart" style="border-color:#ffc526"><b>${esc(SR.yeni.ad)} için erişim şifresi</b><div style="font-size:34px;font-weight:800;letter-spacing:.3em;margin:8px 0;color:#ffc526">${esc(SR.yeni.sifre)}</div><div class="soluk kucuk">Bu şifreyi öğrenciye verin. Bir daha gösterilmez; unutulursa "Şifre yenile".</div><div class="dugmeler" style="justify-content:flex-start;margin:10px 0 0"><button class="ikincil" data-srx="sifreKapat">Tamam, not ettim</button></div></div>` : '') +
      `<div class="kart"><b style="font-size:15px">Sorumlu öğrenci ekle</b><div class="soluk kucuk" style="margin:4px 0 10px">Öğrenci tahtada şifresiyle oyuncu kaydeder; kayıt bitince Atlas maç takvimini çıkarır (7 tur, rakip tekrarı yok, 4.–7. dersler).</div>
        <div class="id-form"><label>Okul no<input id="srNo" inputmode="numeric" placeholder="ör. 1234"></label><label>Ad soyad (no listede yoksa)<input id="srAd"></label><label>Görev<input id="srGorev" value="Satranç Turnuvası"></label></div>
        <div class="dugmeler" style="justify-content:flex-start;margin:12px 0 0"><button class="birincil" data-srx="ekle">Ekle ve şifre ver</button></div><div id="idBilgi" class="id-bilgi"></div></div>` +
      (SR.L.length ? SR.L.map(s => { const E = s.esles, n = (s.oyuncular || []).length, acik = SR.ac[s.id];
        return `<div class="kart"${s.aktif ? '' : ' style="opacity:.6"'}><div class="id-satir"><b style="flex:1;font-size:15px">${esc(s.ad)} <span class="soluk">${esc(s.sinif)}${s.no ? ' · ' + esc(s.no) : ''}</span> · ${esc(s.gorev)}</b>
          <span class="soluk kucuk">${s.aktif ? 'açık' : 'kapalı'} · ${n} oyuncu${E ? ' · eşleştirme yapıldı' : ''}</span></div>
          <div class="dugmeler" style="justify-content:flex-start;margin:10px 0 0;flex-wrap:wrap">
            <button class="ikincil" data-srx="oyuncu" data-id="${s.id}">${acik ? 'Oyuncuları gizle' : 'Oyuncular (' + n + ')'}</button>
            ${E ? `<button class="birincil" data-srx="takvim" data-id="${s.id}">Takvim · PDF / yazdır</button><button class="bag" data-srx="sifirla" data-id="${s.id}">Eşleştirmeyi sıfırla</button>` : ''}
            <button class="ikincil" data-srx="sifre" data-id="${s.id}">Şifre yenile</button>
            <button class="bag" style="${s.aktif ? 'color:var(--kirmizi)' : ''}" data-srx="durum" data-id="${s.id}">${s.aktif ? 'Erişimi kapat' : 'Erişimi aç'}</button></div>
          ${acik ? `<div style="margin-top:10px;columns:2 260px;font-size:13.5px">${(s.oyuncular || []).map((p, i) => `<div>${i + 1}. ${o_(p)} <span class="soluk">${esc(p.no)}</span></div>`).join('') || '<span class="soluk">Henüz oyuncu yok.</span>'}</div>` : ''}</div>`; }).join('')
        : '<div class="kart soluk">Henüz sorumlu öğrenci yok.</div>');
  }
  function srTakvimBelge(s) {
    const E = s.esles || {}, T = E.takvim || [], B = E.bay || [], ay = E.ayar || {}, yer = ay.yer || 'Kütüphane';
    const o_ = p => `${esc(p.ad)}${p.sinif ? ` <span class="k">(${esc(p.sinif)})</span>` : ''}`;
    const gunler = [...new Set([...T.map(x => x.gun), ...B.map(x => x.gun)])].sort();
    const govde = `<p class="k">Yer: ${esc(yer)} · ${E.oyuncu_sayisi || 0} oyuncu · ${E.tur || 7} tur · ${T.length} maç. Puanlama: galibiyet 1, beraberlik ½, mağlubiyet 0. Bay geçen oyuncu 1 puan alır. Puan eşitliğinde averaja bakılır. Hiçbir oyuncu aynı rakiple ikinci kez eşleşmez. Lig sonunda ilk iki oyuncu finalde karşılaşır.<br>Final: ${E.final ? srTarih(E.final) : ''} · ${(ay.dersler || [4])[0]}. ders · ${esc(yer)}. Sorumlu öğrenci: ${esc(s.ad)} (${esc(s.sinif)}).</p>` +
      gunler.map(g => { const M = T.filter(x => x.gun === g), Bg = B.filter(x => x.gun === g), tr_ = [...new Set([...M, ...Bg].map(x => x.tur))].sort((a, b) => a - b);
        return `<h2>${srTarih(g)} · ${tr_.map(t => t + '. tur').join(', ')}</h2><table><tr><th style="width:12%">Ders</th><th style="width:8%">Masa</th><th>Beyaz</th><th>Siyah</th><th style="width:18%">Sonuç</th></tr>${M.map(x => `<tr><td>${x.ders}. ders</td><td>${x.masa}</td><td>${o_(x.beyaz)}</td><td>${o_(x.siyah)}</td><td></td></tr>`).join('')}</table>${Bg.map(x => `<p class="k">Bay (bu tur maçı yok, 1 puan): ${o_(x.oyuncu)}</p>`).join('')}`; }).join('');
    return belgeKabuk(`${s.gorev} · Maç Takvimi`, govde, false, esc(`${s.gorev} · ${yer}`));
  }
  async function srTik(ev) {
    const b = ev.target.closest('button'); if (!b) return false; const d = b.dataset; if (!d.srx) return false;
    const s = (SR.L || []).find(x => String(x.id) === d.id);
    try {
      if (d.srx === 'yenile') { await sorumluOgr(); return true; }
      if (d.srx === 'sifreKapat') { SR.yeni = null; await sorumluOgr(); return true; }
      if (d.srx === 'ekle') {
        const no = kok.querySelector('#srNo').value.trim(), ad = kok.querySelector('#srAd').value.trim(), gorev = kok.querySelector('#srGorev').value.trim();
        if (!no && !ad) { bilgi('Okul numarasını yazın.', 'kirmizi'); return true; }
        const ogr = (OGR || []).find(o => String(o.no) === no);
        const r = await srRpc('umal_sorumlu_ekle', { p_no: no, p_ad: ad || (ogr ? ogr.ad : ''), p_sinif: ogr ? ogr.sinif : '', p_gorev: gorev });
        SR.yeni = r; await sorumluOgr(); return true; }
      if (!s) return true;
      if (d.srx === 'oyuncu') { SR.ac[s.id] = !SR.ac[s.id]; await sorumluOgr(); return true; }
      if (d.srx === 'takvim') { belgeGoster(srTakvimBelge(s), `${s.gorev} Takvim`, false); return true; }
      if (d.srx === 'sifre') { if (!await onayla(`${s.ad} için yeni şifre verilsin mi? Eski şifre çalışmaz.`)) return true; SR.yeni = { ad: s.ad, sifre: await srRpc('umal_sorumlu_sifre_yenile', { p_id: s.id }) }; await sorumluOgr(); return true; }
      if (d.srx === 'durum') { await srRpc('umal_sorumlu_durum', { p_id: s.id, p_aktif: !s.aktif }); await sorumluOgr(); return true; }
      if (d.srx === 'sifirla') { if (!await onayla(`${s.gorev} eşleştirmesi silinsin mi? Kayıt yeniden açılır, takvim yeniden çıkarılmalıdır.`)) return true; await srRpc('umal_sorumlu_esles_sifirla', { p_id: s.id }); await sorumluOgr(); return true; }
    } catch (e) { bilgi(C.hataYaz ? C.hataYaz(e) : (e.message || String(e)), 'kirmizi'); if (!kok.querySelector('#idBilgi')) uyar(e.message || String(e)); }
    return true;
  }
  // 12 Aralık 2026: Sorumluluk ve Beceri Sınavı, okul yönetim programındaki ekranın aynısı (disiplin/sorumluluk2.js, React paketi).
  // Kayıtlar umal_idari'de "sorumluluk2:…" anahtarlarıyla; eski "sorumluluk" kaydı değişmez ve "Eski ekran" düğmesiyle açılır.
  async function sorumluluk2() {
    kok.onclick = kok.oninput = kok.onkeydown = kok.onchange = null;
    // K-1309 (22 Aralık 2026, Ahmet "Orada yazan eski ekran butonu da gereksiz"): Eski ekran düğmesi ve alt yazı kalktı. Eklentinin iç menüsü gizli (sorumluluk-atlas.css);
    // adım sayfasındayken Atlas başlığındaki tek Geri düğmesi eklentinin kendi "Ana ekran" düğmesine basar, ana ekrandayken eskisi gibi İdari İşlemler'e döner.
    kok.innerHTML = bas('Sorumluluk ve Beceri Sınavı', '', '') + '<div id="sr2Kok"><div class="soluk">Yükleniyor…</div></div>';
    const srEv = () => kok.querySelector('#sr2Kok .merlif-home-button'), srEvde = () => { const b = srEv(); return !b || b.classList.contains('active'); };
    const srEtiket = () => { const g = kok.querySelector('[data-id-geri]'), t = g && g.lastChild; if (t && t.nodeType === 3) { const y = srEvde() ? geri.ad : 'Geri'; if (t.nodeValue !== y) t.nodeValue = y; } };
    const srGoz = new MutationObserver(srEtiket); srGoz.observe(kok.querySelector('#sr2Kok'), { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
    const cik = () => { srGoz.disconnect(); if (window.UmalSorumluluk2) window.UmalSorumluluk2.kapat(); kok.onclick = null; };
    kok.onclick = async ev => {
      if (ev.target.closest('[data-id-geri]') && !srEvde()) { srEv().click(); kok.scrollIntoView({ block: 'start' }); return; }
      if (ev.target.closest('[data-id-geri]')) { if (!await onayla('Sorumluluk ekranından çıkılsın mı? Kaydetmediğiniz değişiklikler kaybolur.')) return; cik(); aktif = null; geri.fn(); return; }
      if (ev.target.closest('[data-sr2-eski]')) { cik(); window.UMAL_SR_ESKI = true; ac('sorumluluk', kok, C, geri); }
    };
    try {
      if (!document.getElementById('sr2Stil')) { const l = document.createElement('link'); l.id = 'sr2Stil'; l.rel = 'stylesheet'; l.href = 'disiplin/sorumluluk2.css?v=202612121600'; document.head.appendChild(l); }
      if (!document.getElementById('sr2AtlasStil')) { const l2 = document.createElement('link'); l2.id = 'sr2AtlasStil'; l2.rel = 'stylesheet'; l2.href = 'disiplin/sorumluluk-atlas.css?v=202612221130'; document.head.appendChild(l2); }   /* 21 Aralık 2026: Atlas renkleri (yalnız renk, orijinalden sonra) */
      if (!window.UmalSorumluluk2) await new Promise((ok, red) => { const sc = document.createElement('script'); sc.src = 'disiplin/sorumluluk2.js?v=202612221150'; sc.onload = ok; sc.onerror = () => red(new Error('Sorumluluk ekranı yüklenemedi')); document.head.appendChild(sc); });
      window.UmalSorumluluk2.ac(kok.querySelector('#sr2Kok'), { sb: C.sb, eposta: C.eposta, israrla: C.israrla, programYukle: C.programYukle, xlsxSatirlar: C.xlsxSatirlar, xlsSatirlar: C.xlsSatirlar, egitimYili: egitimYili(),
        okul: { schoolName: 'Ümraniye Merkez Anadolu Lisesi', schoolCode: '', district: 'Ümraniye', province: 'İstanbul', principal: MUDUR, address: '' } });
    } catch (e) { kok.querySelector('#sr2Kok').innerHTML = `<div class="kart"><b>Sorumluluk ekranı açılamadı.</b><div class="soluk">${esc(C.hataYaz ? C.hataYaz(e) : (e.message || String(e)))}</div></div>`; }
  }
  async function ac(id, el, ctx, geriBilgi) {
    C = ctx; kok = el; geri = geriBilgi; aktif = id; stil();
    kok.innerHTML = '<div class="soluk">Yükleniyor…</div>';
    try { [OGR, PRG] = await Promise.all([C.ogrencileriYukle().catch(() => []), C.programYukle().catch(() => null)]); } catch (e) {}
    OGR = (OGR || []).filter(o => /^\d+-/.test(o.sinif || ''));
    if (id === 'sorumluluk' && !window.UMAL_SR_ESKI) return sorumluluk2();
    window.UMAL_SR_ESKI = false;
    kok.onclick = async ev => {
      if (ev.target.closest('[data-id-geri]')) { if (degisti() && !await onayla('Kaydedilmemiş değişiklikler var. Kaydetmeden çıkılsın mı?')) return; aktif = null; kok.onclick = kok.oninput = kok.onkeydown = kok.onchange = null; geri.fn(); return; }
      ({ sorumluluk: sbTik, telafi: tfTik, kurul: krTik, sinifOlustur: soTik, veli: vtTik, sok: skTik, evrak: evTik, zumre: zmTik, devam: dvTik, dyk: dyTik, dilek: dlTik, video: vdTik, site: siTik, evde: eeTik, sosyal: seTik, turnuva: trTik, sorumluOgr: srTik, tahliye: thTik, ariza: lmTik, kutuphane: lmTik, ziyaretci: lmTik, demirbas: lmTik, mezun: lmTik, denetim: dnTik }[aktif])(ev);
    };
    kok.onchange = async ev => { const t = ev.target; if (aktif === 'denetim' && t.dataset && 'dnpdf' in t.dataset) return dnPdfYukle(ev); if (aktif === 'sok' && t.dataset && t.dataset.skdosya) return skDevamDosya(ev); if (aktif === 'sok' && t.dataset && t.dataset.sknot) return skNotDosya(ev); if (aktif === 'sorumluluk' && t.dataset && 'sbliste' in t.dataset) return sbDosya(ev); if (aktif === 'dyk') return dyDosya(ev); if (aktif === 'evde') return eeDosya(ev); if (aktif === 'sosyal') return seDosya(ev); if (LMC[aktif]) { const t_ = ev.target; if (t_.dataset && (t_.dataset.lmfoto || t_.dataset.lmexcel)) return lmDosya(ev); return lmGirdi(ev); } if (aktif === 'evrak' && t.dataset && t.dataset.egdosya) return egDosya(ev); if (aktif === 'evrak') return evDosya(ev); if (aktif === 'zumre' && t.dataset && t.dataset.zssec != null) { ZS.A = ZS.A || {}; ZS.A[t.dataset.zssec] = t.value; ZS.degisti = true; zsCiz(); return; } if (aktif === 'zumre') return zmDosya(ev); if (aktif === 'devam') return dvDosya(ev); if (aktif !== 'veli' || !t.dataset || !t.dataset.vtdosya || !t.files.length) return; const M = VT.M; let top = 0, hata = '';
      for (const f of t.files) { try { const sat = /\.xlsx$/i.test(f.name) ? await C.xlsxSatirlar(f) : /\.(xls|html?|xml)$/i.test(f.name) ? await C.xlsSatirlar(f) : (await f.text()).split(/\r?\n/).map(x => x.split(x.includes('\t') ? '\t' : x.includes(';') ? ';' : ',').map(z => z.replace(/^"|"$/g, '')));
          const r = vtDevamOku(sat); if (r.n) { M.devam = Object.assign(M.devam || {}, r.R); top += r.n; } else hata = `${f.name}: ${r.hata}`; } catch (e) { hata = `${f.name}: okunamadı (${e.message || e})`; } }
      VT.degisti = true; vtCiz(); if (top) bilgi(`${top} öğrencinin devamsızlığı yüklendi. Kaydet'e basmayı unutmayın.`, 'yesil'); if (hata) uyar(hata); };
    kok.oninput = ev => ({ sorumluluk: sbGirdi, telafi: tfGirdi, kurul: krGirdi, sinifOlustur: soGirdi, veli: vtGirdi, sok: skGirdi, evrak: evGirdi, zumre: zmGirdi, devam: dvGirdi, dyk: dyGirdi, dilek: dlGirdi, video: vdGirdi, site: siGirdi, evde: eeGirdi, sosyal: seGirdi, turnuva: () => {}, sorumluOgr: () => {}, tahliye: () => {}, ariza: lmGirdi, kutuphane: lmGirdi, ziyaretci: lmGirdi, demirbas: lmGirdi, mezun: lmGirdi, denetim: dnGirdi }[aktif])(ev);
    kok.onkeydown = ev => { if (aktif === 'kurul') krEnter(ev); };
    if (id === 'sorumluluk') return sorumluluk();
    if (id === 'telafi') return telafi();
    if (id === 'kurul') return kurul();
    if (id === 'sinifOlustur') return sinifOlustur();
    if (id === 'veli') return veli();
    if (id === 'sok') return sok();
    if (id === 'evrak') return evrak();
    if (id === 'zumre') return zumre();
    if (id === 'devam') return devam();
    if (id === 'dyk') return dyk();
    if (id === 'dilek') return dilek();
    if (id === 'video') return video();
    if (id === 'site') return siteIcerik();
    if (id === 'evde') return evde();
    if (id === 'sosyal') return sosyal();
    if (id === 'turnuva') return turnuva();
    if (id === 'sorumluOgr') return sorumluOgr();
    if (id === 'tahliye') return tahliye();
    if (id === 'denetim') { DN.M = null; DN.ekran = 'liste'; DN.r = null; DN.degisti = false; DN.sec = null; return denetim(); }
    if (LMC[id]) return lmAc(id);
  }
  function stil() {
    if (document.getElementById('idariStil')) return;
    const s = document.createElement('style'); s.id = 'idariStil';
    s.textContent = `
.id-bas-sag{margin-right:76px!important;flex-wrap:wrap}@media (max-width:760px){.id-bas-sag{margin-right:0!important}}
.id-bilgi{margin-top:10px;font-size:14px;color:var(--soluk);white-space:pre-wrap}.id-bilgi.yesil{color:#3ef08a}.id-bilgi.kirmizi{color:#ff6b6b}
.id-et{display:block;font-size:12.5px;font-weight:700;color:var(--soluk);margin:10px 0 5px;letter-spacing:.02em}
.id-form{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px 16px;align-items:start}.id-form label{display:flex;flex-direction:column;gap:5px;font-size:12.5px;font-weight:700;color:var(--soluk)}.id-form label.genis{grid-column:1/-1}.id-form textarea{width:100%;box-sizing:border-box}.id-form .id-tik{grid-column:1/-1}
.id-satir{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.id-satir>input{flex:1 1 160px;min-width:120px}
.id-sb{display:grid;grid-template-columns:230px 1fr;gap:14px;align-items:start;margin-top:10px}.id-yan{background:var(--kart);border:1px solid var(--cizgi);border-radius:16px;padding:12px;position:sticky;top:10px}.id-yan h3{margin:0 0 8px;font-size:14px;letter-spacing:.06em;color:var(--soluk);display:flex;align-items:center;justify-content:space-between;gap:8px}.id-mini{padding:6px 12px!important;font-size:13px!important;border-radius:9px!important;min-height:0!important;width:auto!important;letter-spacing:0;font-weight:700}
.id-prg{display:block;width:100%;text-align:left;background:var(--koyu);border:1px solid var(--cizgi);border-radius:11px;padding:8px 10px;margin-top:6px;color:inherit;cursor:pointer}.id-prg b{display:block;font-size:14px}.id-prg small{color:var(--soluk)}.id-prg.secili{border-color:var(--neon);box-shadow:0 0 10px rgba(34,232,255,.3)}
.id-ozet{display:grid;grid-template-columns:1fr auto;gap:3px 8px;margin-top:12px;font-size:13px;color:var(--soluk)}.id-ozet b{color:#e9fdff;text-align:right}
.id-grup h2{font-size:13px;letter-spacing:.12em;color:var(--soluk);margin:6px 0 8px}.id-kartlar{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px;margin-bottom:14px}.id-kartlar button{text-align:left;background:var(--kart);border:1px solid var(--cizgi);border-left:3px solid var(--neon);border-radius:13px;padding:11px 13px;color:inherit;cursor:pointer}.id-kartlar button:hover{border-color:var(--neon)}.id-kartlar b{display:block}.id-kartlar small{color:var(--soluk)}
.id-grup:last-child .id-kartlar button{border-left-color:#ff9a3a}
.id-modbas{display:flex;align-items:center;gap:12px;margin-bottom:10px}.id-modbas h2{margin:0;font-size:19px}
.id-ogr{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:5px;max-height:360px;overflow:auto}.id-ogr button{display:flex;gap:8px;text-align:left;background:var(--koyu);border:1px solid var(--cizgi);border-radius:9px;padding:6px 9px;color:#a9bcd8;cursor:pointer;font-size:13.5px}.id-ogr button b{color:var(--neon);min-width:38px}.id-ogr button.secili{border-color:var(--neon);background:rgba(34,232,255,.12);color:#fff}
.id-sinif{max-height:110px;overflow:auto}
.id-say{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:8px}.id-say div{background:var(--koyu);border:1px solid var(--cizgi);border-radius:12px;padding:8px 14px;min-width:96px}.id-say b{display:block;font-size:22px;color:var(--neon)}.id-say span{font-size:12px;color:var(--soluk)}
.id-uyari{border:1px solid rgba(255,154,58,.6);background:rgba(255,154,58,.08);border-radius:12px;padding:10px 14px;margin:10px 0;font-size:13.5px}.id-uyari ul{margin:6px 0 0;padding-left:18px}
.id-kaydir{overflow:auto;max-width:100%}.id-liste input{min-width:0}.id-liste tr.yer td{background:rgba(62,240,138,.06)}.id-liste tr.cak td{background:rgba(255,154,58,.14)}.id-liste tr.kilit td{opacity:.75}
.id-izgara th{font-size:11.5px;text-align:center;white-space:nowrap}.id-hucre{width:40px;height:30px;border-radius:8px;border:1px dashed var(--cizgi);background:none;color:#04222b;font-weight:900;cursor:pointer}.id-hucre:hover{border-color:var(--neon)}.id-hucre.yer{background:var(--neon);border-style:solid;border-color:var(--neon)}.id-hucre.kilit{opacity:.5}
.id-tik{display:inline-flex;align-items:center;gap:9px;background:none;border:0;color:inherit;cursor:pointer;padding:4px 0;text-align:left;font:inherit}.id-tik i{flex:none;width:20px;height:20px;border-radius:6px;border:1.5px solid #5c7699;display:grid;place-items:center}.id-tik.secili i{background:var(--neon);border-color:var(--neon)}.id-tik.secili i:after{content:"";width:9px;height:5px;border-left:2.5px solid #04222b;border-bottom:2.5px solid #04222b;transform:rotate(-45deg) translate(1px,-1px)}
.id-liste td,.id-izgara td{white-space:nowrap}.id-liste input[data-tarih]{min-width:0!important;width:118px}
.cip.mini{padding:3px 9px;font-size:12px;min-width:0}
.id-tfgun{border-left:3px solid var(--neon)}.id-tfslot{background:var(--koyu);border:1px solid var(--cizgi);border-radius:12px;padding:10px;margin-top:8px}.id-tfsv{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px;margin-top:8px}.id-tfsv>div{border-left:3px solid var(--sv);padding-left:8px;display:flex;flex-direction:column;gap:4px}.id-tfsv textarea{width:100%;box-sizing:border-box;font-size:13px}.id-svno{font-weight:900;color:var(--sv);font-size:13px}.id-tfders{display:flex;gap:6px}
.id-not{font-size:13.5px;line-height:1.5;color:#c3d5ee;border-left:3px solid #ff9a3a}
.id-iki{display:grid;grid-template-columns:1.6fr 1fr;gap:12px}.id-kurullar{display:grid;grid-template-columns:repeat(auto-fill,minmax(380px,1fr));gap:10px}.id-kurul{display:flex;flex-direction:column;gap:6px}.id-kurul>.id-satir:first-child>input{flex:1 1 100%}
.id-uyeler{display:flex;flex-wrap:wrap;gap:5px}.id-uye{display:inline-flex;align-items:center;gap:4px;background:var(--koyu);border:1px solid var(--cizgi);border-radius:9px;padding:3px 4px 3px 8px;font-size:13px}.id-uye input{width:96px;padding:2px 6px;font-size:12px;border-radius:7px}.id-uye button{background:none;border:0;color:var(--kirmizi);cursor:pointer}
.id-sube{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin:10px 0}.id-sube .kart{border-top:3px solid var(--sv,#22e8ff);padding:10px 12px;margin:0}.id-sube b{display:block;font-size:18px}.id-sube span{display:block}.id-sube small{color:var(--soluk)}.id-sube .uyari{border-top-color:#ff9a3a}
.eg-sat{display:grid;grid-template-columns:1.3fr 1fr .7fr 1fr .8fr .7fr;gap:10px;align-items:center;width:100%;text-align:left;padding:10px 12px;border-radius:10px;border:1px solid var(--cizgi,rgba(255,255,255,.1));background:transparent;color:inherit;font:inherit;margin-top:6px;cursor:pointer}.eg-sat.secili{border-color:#ffd43b;background:rgba(255,212,59,.07)}.eg-bas{cursor:default;border:0;padding:0 12px;color:var(--soluk);font-size:12px}.eg-iki{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:14px;align-items:start}@media (max-width:1100px){.eg-iki{grid-template-columns:1fr}.eg-sat{grid-template-columns:1fr 1fr}.eg-bas{display:none}}.eg-hf{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;margin-top:10px}.eg-gun{border:1px solid var(--cizgi,rgba(255,255,255,.1));border-radius:10px;padding:6px;min-height:110px}.eg-gun>b{display:block;font-size:12px;color:var(--soluk);margin-bottom:6px}.eg-ks{display:block;width:100%;text-align:left;border:0;border-left:3px solid var(--r);background:rgba(255,255,255,.05);border-radius:6px;padding:5px 7px;margin-bottom:6px;font-size:12px;color:inherit;cursor:pointer;overflow-wrap:break-word;hyphens:auto}.eg-ks small{display:block;color:var(--soluk)}.eg-ks i{display:block;font-style:normal;color:#ffd43b}.eg-pl{width:100%;border-collapse:collapse;font-size:13px}.eg-pl th,.eg-pl td{padding:5px 6px;border-bottom:1px solid var(--cizgi,rgba(255,255,255,.08));text-align:left}.eg-pl th{color:var(--soluk);font-weight:600}.eg-ay td{font-weight:800;color:#ffe580;background:rgba(255,212,59,.06)}.eg-yon h3{margin:14px 0 4px;font-size:15px;color:#bff9ff}.eg-yon p,.eg-yon li{line-height:1.6}.eg-yon ul{margin:0;padding-left:20px}.eg-yt{border-collapse:collapse;margin:6px 0;font-size:13px}.eg-yt td{border:1px solid var(--cizgi,rgba(255,255,255,.15));padding:4px 8px}.eg-yt td:nth-child(even){font-weight:800;text-align:center;color:#ffe580}
.dya-adim{display:flex;align-items:center;gap:10px;font-size:15px;flex-wrap:wrap}.dya-adim i{font-style:normal;display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:var(--neon);color:#04222b;font-weight:900}.dya-ozet{display:flex;gap:10px;flex-wrap:wrap;margin:10px 0}.dya-ozet>div{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:8px 14px}.dya-ozet b{display:block;font-size:22px}.dya-kut{margin:0 0 5px;padding:5px 7px;border-radius:8px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12)}
.id-adimlar{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}.id-adimlar button{display:flex;align-items:center;gap:7px;background:var(--kart);border:1px solid var(--cizgi);border-radius:12px;padding:7px 12px;color:#a9bcd8;cursor:pointer;font-weight:700;font-size:13px}.id-adimlar span{display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:var(--koyu);font-size:12px}.id-adimlar button.secili{border-color:var(--neon);color:#fff}.id-adimlar button.secili span{background:var(--neon);color:#04222b}
.id-takip{background:var(--koyu);border:1px solid var(--cizgi);border-radius:10px;padding:6px 8px;margin-bottom:6px}
@media (max-width:760px){.id-sb{grid-template-columns:1fr}.id-yan{position:static}.id-iki{grid-template-columns:1fr}.id-kurullar{grid-template-columns:1fr}}`;
    document.head.appendChild(s);
  }
  window.UmalIdari = { ac, MODULLER, ikon, _test: { zmGundemCikar, sbOtomatik, sbCakisma, soDagit: () => soDagit, tabloOku, evDosyaIsle: R => { EV.M = { so: {}, okul: {} }; const n = evDosyaIsle(R); return { n, okul: EV.M.okul }; }, evSiniflarAyarla: (o, p) => { OGR = o; PRG = p; } } };
  window.UmalIdari.dosyaOku = async (f, yard) => { const c0 = C; if (!C) C = yard; try { return await dosyaSatirlar(f); } finally { C = c0; } };   // K-760: takvim aktarımı da kullanır
  window.UmalIdari.tabloOku = tabloOku;
})();
