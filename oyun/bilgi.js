/* Bilgi yarışması — telefonda tek başına ya da düello (5 Aralık 2026). Öğrenci: Atlas Arena ekranından; öğretmen: panelde Atlas Arena bölümünden.
   Sorular tahtadaki bilgi yarışmasının havuzundan (sunucu: umal_arena_soru). Zaman sunucuda tutulur; her soru için iki kısa istek (soruyu al, cevabı gönder).
   Canlı bağlantı açılmaz. Ağır efekt yok: bulanıklık yok, sonsuz animasyon yok; yalnız süre halkası ve kısa giriş geçişleri.
   ac({ sb, kok, no(), kod(), uyar, geri, ogretmen }) — öğretmende no() ve kod() boş döner, kimlik panel oturumundandır. */
(function () {
  'use strict';
  let C = null, kok = null, ekran = 'kapali', O = null, G = null, S = null, z = 0, mesgul = false, secilen = null, konuSec = null, mod = 'tek';
  // 30 Aralık 2026 (Ahmet): zorluk seçimi. 1 Kolay, 2 Orta, 3 Zor (sunucuda 3 ve 4), 0 Hepsi (eski davranış). Sunucu seviye sayılarını (s1, s2, s3) vermiyorsa seçim hiç görünmez, oyun eskisi gibi başlar.
  const ZR = [[1, 'Kolay'], [2, 'Orta'], [3, 'Zor'], [0, 'Hepsi']], zAd = z => (ZR.find(x => x[0] === +z && x[0]) || [0, ''])[1];
  let zor = 0; try { zor = +localStorage.getItem('umal_bq_zorluk') || 0; } catch (e) {} if (![0, 1, 2, 3].includes(zor)) zor = 0;
  const zVar = () => !!(O && (O.konular || []).some(k => k.s1 != null)), zNo = () => zVar() ? zor : 0;
  const kSay = k => zNo() ? +k['s' + zNo()] || 0 : k.n;
  const zEk = z => zAd(z) ? '\u00a0· ' + zAd(z) : '';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const tr = 'tr-TR', SURE = 15000;
  // Matematik yazımı: √ üstü çizgili kök, sayısal kesirler alt alta, ^ üs olarak (birimler ve metin olduğu gibi kalır)
  const KOK = '(?:√(?:\\d+(?:,\\d+)?|[a-zπ]|\\([^)]*\\)))';
  const TERIM = `(?:[−-]?\\d*(?:${KOK}|\\d+(?:,\\d+)?|π)π?)`;
  const kokYaz = h => h.replace(/√(\([^)]*\)|\d+(?:,\d+)?|[a-zπ])/g, (m, a) => `<span class="bq-kok"><span class="bq-kok-a"><svg class="bq-kok-s" viewBox="0 0 60 100" preserveAspectRatio="none" aria-hidden="true"><path d="M3 60 L16 51 L31 99 L60 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="miter" stroke-linecap="square" vector-effect="non-scaling-stroke"/></svg>${a.replace(/^\((.*)\)$/, '$1')}</span></span>`);
  function mat(t) {
    let h = esc(t);
    h = h.replace(new RegExp(`(^|[\\s(=+·×])(${TERIM})/(${TERIM})(?=$|[\\s)=+·×.,?])`, 'g'), (m, on, a, b) => `${on}<span class="bq-kes"><span>${kokYaz(a)}</span><span>${kokYaz(b)}</span></span>`);
    h = kokYaz(h);
    h = h.replace(/(\d|\))\^([−-]?\d+)/g, '$1<sup>$2</sup>');
    return h;
  }
  const bas = a => String(a || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toLocaleUpperCase(tr);
  const AV = [['#ff6b9a', '#a3124a'], ['#4f8cff', '#1f3aa8'], ['#ffc94a', '#b86b00'], ['#34d399', '#0b6b4a'], ['#a35cff', '#4b1fa8'], ['#22e8ff', '#0b5c7a'], ['#ff8a3d', '#a3430b'], ['#5aa8ff', '#1b3c8a']];
  const av = ad => { const r = AV[[...String(ad || '')].reduce((a, c) => a + c.charCodeAt(0), 0) % AV.length]; return `<i class="bq-av" style="--a:${r[0]};--b:${r[1]}">${esc(bas(ad))}</i>`; };
  const uyar = m => (C.uyar || alert)(m);
  const ogr = () => !!(C && C.ogretmen);
  // 15 Aralık 2026: bilgisayardaki panelde (Atlas Arena) Arena ana sayfasıyla aynı düzen: sola yaslı geniş sütun, konum satırı, geri + başlık, bölüm adları. Telefon ve öğrenci ekranı değişmez.
  const pn = () => !!(C && C.panel) && window.matchMedia('(min-width: 761px)').matches;
  const kab = () => pn() ? 'bq bq-pn' : 'bq';
  const PB = { 'BİLGİ YARIŞMASI': 'Bilgi yarışması', 'MEYDAN OKU': 'Meydan oku', 'TEK BAŞINA': 'Tek başına' };
  const KS = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  const KIK = {
    'Karışık': '<path d="M4 7h3l10 10h3M4 17h3l3-3M14 10l3-3h3M18 5l2 2-2 2M18 15l2 2-2 2"/>',
    'Bayraklar': '<path d="M5 21V4h11l-2 4 2 4H5"/>',
    'Biyoloji': '<path d="M5 19c0-8 6-14 14-14 0 8-6 14-14 14zM5 19l8-8"/>',
    'Coğrafya': '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3.5 3.5 3.5 14.5 0 18M12 3c-3.5 3.5-3.5 14.5 0 18"/>',
    'Edebiyat': '<path d="M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12"/>',
    'Felsefe': '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
    'Fizik': '<circle cx="12" cy="12" r="1.6"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-60 12 12)"/>',
    'Futbol': '<circle cx="12" cy="12" r="9"/><path d="m12 7.5 4 2.9-1.5 4.6h-5L8 10.4z"/>',
    'Genel Kültür': '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    'İngilizce': '<path d="M4 5h16v11H9l-5 4zM8 9.5h8M8 12.5h5"/>',
    'Kimya': '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3M7.5 15h9"/>',
    'Matematik': '<path d="M17 5H7l6 7-6 7h10"/>',
    'Sosyal Bilimler': '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 5a3 3 0 0 1 0 6M21 20c0-2.5-1.5-4.6-3.5-5.5"/>',
    'Spor': '<circle cx="12" cy="14" r="7"/><path d="M12 14v-4M10 3h4M12 3v4"/>',
    'Camiler': '<path d="M4 21V9M20 21V9M4 9l0-3M20 9V6M7 21v-6a5 5 0 0 1 10 0v6M12 10V7M3 21h18M10 21v-3a2 2 0 0 1 4 0v3"/>',
    'Kiliseler': '<path d="M12 3v5M10 5h4M12 8l5 4v9H7v-9zM7 15l-4 2v4h18v-4l-4-2M10.5 21v-3a1.5 1.5 0 0 1 3 0v3"/>',
    'Müzeler': '<path d="M3 9.5 12 4l9 5.5zM5.5 9.5V17M10 9.5V17M14 9.5V17M18.5 9.5V17M4 17h16M3 20.5h18"/>',
    'Meşhur Yemekler': '<path d="M7 3v7a2.5 2.5 0 0 1-5 0V3M4.5 3v18M20 21V3c-3 1-4.5 4-4.5 8.5H20"/>',
    'Sanat': '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2.2-.6-1.5.3-2.800 2-2.800H18a3 3 0 0 0 3-3c0-5.5-4-10-9-10z"/><path d="M7.5 12h.01M9.5 8h.01M14 7.5h.01"/>',
    'Sinema': '<rect x="3" y="9" width="18" height="12" rx="2"/><path d="m3 9 1-4.5 16-1.5.5 3zM8.5 4.2 10.5 8M13.5 3.700l2 3.800"/>',
    'Şehir Rehberi': '<path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.800 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    'Şehirler ve Başkentler': '<path d="M3 21h18M5 21V9l6-3v15M11 10h8v11M8 12v.01M8 16v.01M15 14v.01M15 17.5v.01"/>',
    'Tatil Yerleri': '<path d="M12 12v9M4 12a8 8 0 0 1 16 0zM12 4V3M3 21h18"/>',
    'İngilizce YDT': '<path d="M4 5h16v11H9l-5 4zM8 9.5h8M8 12.5h5"/>',
    'Tarih': '<path d="M3 21h18M4 10h16M12 3 4 8h16zM6 10v8M10 10v8M14 10v8M18 10v8"/>',
  };
  const KRENK = { yesil: '#3ee08f', turuncu: '#ffb14a', mor: '#b58cff', sari: '#ffd23f', mavi: '#22e8ff' };
  const KR = { Biyoloji: 'yesil', Fizik: 'yesil', Kimya: 'yesil', Matematik: 'yesil', Edebiyat: 'turuncu', Felsefe: 'turuncu', Tarih: 'turuncu', 'Sosyal Bilimler': 'turuncu', 'Coğrafya': 'turuncu', Camiler: 'mor', Kiliseler: 'mor', 'Müzeler': 'mor', Sanat: 'mor', Sinema: 'mor', Futbol: 'sari', Spor: 'sari', 'Meşhur Yemekler': 'sari', 'Genel Kültür': 'sari' };
  const krenk = ad => KRENK[KR[ad] || 'mavi'];
  const kik = ad => `<svg class="bqk-ik" viewBox="0 0 24 24" ${KS} aria-hidden="true">${KIK[ad] || '<circle cx="12" cy="12" r="8"/>'}</svg>`;
  // simgeler (dolgulu, iki tonlu)
  const IK = {
    tek: `<svg viewBox="0 0 24 24" ${KS}><circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.6-4 3.6-6 7.5-6s6.9 2 7.5 6"/></svg>`,
    duello: `<svg viewBox="0 0 24 24" ${KS}><path d="M14.5 17.5 3.5 6.5v-3h3l11 11M13 19l6-6M16 16l4.5 4.5M9.5 14.5 5 19M4 16l4 4M14 9l4.5-5.5h2v2L15 10"/></svg>`,
    kupa: `<svg viewBox="0 0 24 24" ${KS}><path d="M7 4h10v5a5 5 0 0 1-10 0zM7 5.5H4v1.5a3 3 0 0 0 3 3M17 5.5h3v1.5a3 3 0 0 1-3 3M12 14v3M8.5 20h7M10 17h4"/></svg>`,
    gelen: `<svg viewBox="0 0 24 24" ${KS}><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7.5 8 5.5 8-5.5"/></svg>`,
    tik: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    carpi: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round"><path d="m6.5 6.5 11 11M17.5 6.5l-11 11"/></svg>',
    geri: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  };
  const SEKIL = ['<svg viewBox="0 0 24 24"><path d="M12 3.5 21.5 20h-19z" fill="currentColor"/></svg>', '<svg viewBox="0 0 24 24"><path d="M12 2.5 21.5 12 12 21.5 2.5 12z" fill="currentColor"/></svg>',
    '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="currentColor"/></svg>', '<svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="3" fill="currentColor"/></svg>'];

  async function rpc(ad, p, kimlik) {
    try {
      const k = kimlik ? { p_no: C.no ? (C.no() || '') : '', p_kod: C.kod ? (C.kod() || '') : '' } : {};
      const { data, error } = await C.sb.rpc(ad, Object.assign(k, p || {}));
      if (error) return { ok: false, hata: /does not exist|schema cache|Could not find/i.test(error.message || '') ? 'Bilgi yarışması henüz hazırlanıyor.' : 'Bağlantı kurulamadı.', ag: true };
      return data || { ok: false, hata: 'Bağlantı kurulamadı.', ag: true };
    } catch (e) { return { ok: false, hata: 'Bağlantı kurulamadı.', ag: true }; }
  }

  function stil() {
    if (document.getElementById('bqStil')) return;
    const s = document.createElement('style'); s.id = 'bqStil';
    s.textContent = `
.bq{--bk:var(--hs,linear-gradient(180deg,#172944,#111e34));--bc:#22385a;--bn:var(--neon,#22e8ff);--bs:var(--soluk,#9fb3cc);max-width:none;margin:0 0 18px;padding:0;position:relative;color:#eef4ff;font-size:14px;border:0;border-radius:0;background:none}
.bq-ust{display:flex;align-items:center;gap:10px}.bq-ust b{font-weight:800;letter-spacing:.08em;font-size:14px;flex:1}
.bq-geri{display:inline-flex;align-items:center;gap:6px;height:36px;padding:0 14px 0 10px;border-radius:999px;background:#ffffff12;border:1px solid #ffffff24;color:#eef4ff;font:inherit;font-weight:700;font-size:13px;cursor:pointer;white-space:nowrap}
.bq-geri svg{width:16px;height:16px}
.bq-et{font-size:13px;font-weight:700;color:var(--bs);margin:0 0 8px}
.bq-sek{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:4px;padding:4px;border:1px solid var(--cizgi,#2a4468);border-radius:14px;background:rgba(127,178,255,.05)}
.bq-sek button{min-width:0;min-height:44px;margin:0;padding:6px 4px;border:1px solid transparent;border-radius:10px;background:none;color:var(--bs);font:inherit;font-size:14.5px;font-weight:600;cursor:pointer;white-space:nowrap}
.bq-sek button.secili{border-color:var(--bn);background:rgba(34,232,255,.14);color:#fff;font-weight:700}
.bq-oyna{background:var(--bk);border:1px solid var(--bn);border-radius:20px;padding:16px;margin-top:0}
.bq-oyna .bq-sek{margin-bottom:16px}.bq-oyna .bq-btn{margin-top:0}
.bq-ne{text-align:center;color:var(--bs);font-size:13px;margin:-4px 0 12px}
.bq-iki{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px}
.bq-mod{border:1px solid color-mix(in srgb,var(--c) 55%,transparent);border-radius:20px;padding:16px 8px;color:#fff;font:inherit;cursor:pointer;min-height:148px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;text-align:center;background:var(--bk)}
.bq-mod.t{--c:#22e8ff}.bq-mod.d{--c:#b58cff}
.bq-mod i,.bq-kt{display:grid;place-items:center;flex:none;color:var(--c);background:linear-gradient(145deg,color-mix(in srgb,var(--c) 26%,transparent),color-mix(in srgb,var(--c) 8%,transparent));border:1px solid color-mix(in srgb,var(--c) 45%,transparent)}
.bq-mod i{width:52px;height:52px;border-radius:13px;margin-bottom:8px}.bq-mod i svg{width:26px;height:26px}
.bq-mod b{font-size:16px;font-weight:800;white-space:nowrap}.bq-mod small{font-size:12.5px;color:var(--bs);font-weight:500;white-space:nowrap}
.bq-mod:active,.bq-konu button:active,.bq-btn:active{transform:scale(.98)}
.bq-cam{background:var(--bk);border:1px solid var(--bc);border-radius:20px;padding:14px 16px 16px;margin-top:12px}
.bq-bas{display:flex;align-items:center;gap:8px;font-weight:800;font-size:14px;margin-bottom:8px}.bq-bas svg{width:20px;height:20px;color:#ffd23f}
.bq-bos{color:#9fb3cc;font-size:13px;line-height:1.5}
.bq-av{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:11.5px;color:#fff;font-style:normal;flex:none;background:linear-gradient(140deg,var(--a),var(--b))}
.bq-sat{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:16px;background:#ffffff0a;border:1px solid #ffffff14;margin-top:7px}
.bq-sat.ben{border-color:var(--bn);background:rgba(34,232,255,.10)}
.bq-sat .n{flex:1;min-width:0;font-weight:700}.bq-sat .n small{display:block;color:#9fb3cc;font-weight:600;font-size:11.5px}.bq-sat em{font-style:normal;font-weight:800;color:#7ff6ff;font-variant-numeric:tabular-nums}
.bq-k{display:inline-flex;align-items:center;justify-content:center;border:0;border-radius:12px;padding:9px 14px;font:inherit;font-weight:800;font-size:13px;cursor:pointer;color:#06202a;background:var(--bn);white-space:nowrap}
.bq-k.ik{background:#ffffff14;color:#eef4ff;border:1px solid #ffffff26}
.bq-rek{display:grid;grid-template-columns:1fr 1fr;gap:7px}.bq-rek div{background:#ffffff0a;border:1px solid #ffffff14;border-radius:14px;padding:8px 10px;font-weight:700;font-size:13px;display:flex;align-items:center;justify-content:space-between;gap:8px}
.bq-rek em{font-style:normal;color:#ffd77a;font-weight:800}
.bq-konu{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px}
.bq-konu button{border:1px solid var(--bc);background:var(--bk);color:#fff;border-radius:18px;padding:10px;min-height:76px;min-width:0;font:inherit;font-weight:700;font-size:14px;line-height:1.2;text-align:left;cursor:pointer;display:flex;align-items:center;gap:10px}
.bq-konu button small{color:var(--bs);font-weight:500;font-size:12px}.bq-konu button.ka{grid-column:1 / -1;border-color:var(--bn)}
.bq-konu button[disabled]{opacity:.45;cursor:default;transform:none}
.bq-kt{width:40px;height:40px;border-radius:12px}.bq-kt .bqk-ik{width:21px;height:21px;color:inherit}
.bq-ara{width:100%;margin-top:12px;border-radius:14px;border:1px solid #ffffff2a;background:#ffffff10;color:#fff;font:inherit;font-size:15px;padding:12px 14px;box-sizing:border-box}
.bq-ark{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}
.bq-ark button{display:flex;align-items:center;gap:8px;border:1px solid #ffffff1c;background:#ffffff0a;color:#eef4ff;border-radius:16px;padding:8px 10px;font:inherit;font-weight:700;font-size:13px;cursor:pointer;text-align:left;min-width:0}
.bq-ark button span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bq-baslik{font-size:22px;font-weight:800;margin-top:14px;line-height:1.2}.bq-alt{color:#9fb3cc;font-size:13px;margin-top:4px}
.bq-ilerle{display:flex;gap:4px;margin-top:12px}.bq-ilerle i{flex:1;height:5px;border-radius:3px;background:#ffffff14}.bq-ilerle i.d{background:#2be89c}.bq-ilerle i.y{background:#ff5f6d}.bq-ilerle i.s{background:var(--bn)}
.bq-bilgi{display:flex;justify-content:space-between;color:var(--bs);font-weight:700;font-size:12.5px;margin-top:10px}.bq-bilgi b{color:#fff}
.bq-halka{width:84px;height:84px;margin:10px auto 0;position:relative}.bq-halka svg{position:absolute;inset:0;transform:rotate(-90deg)}
.bq-halka circle.on{stroke-dasharray:251.3;animation:bqHalka linear forwards}@keyframes bqHalka{to{stroke-dashoffset:251.3}}
.bq-halka b{position:absolute;inset:0;display:grid;place-items:center;font-size:30px;font-weight:800;font-variant-numeric:tabular-nums}
.bq-soru{font-size:19px;font-weight:800;line-height:1.38;text-align:center;margin:12px 4px 14px}
.bq-resim{display:block;margin:0 auto 14px;max-width:62%;max-height:150px;border-radius:10px;box-shadow:0 6px 18px #0008;background:#fff}
.bq-siklar{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.bq-sik{min-height:104px;border-radius:20px;padding:12px;display:flex;flex-direction:column;justify-content:space-between;align-items:flex-start;gap:8px;font:inherit;font-weight:800;font-size:15px;line-height:1.25;color:#fff;text-align:left;
 position:relative;border:1px solid color-mix(in srgb,var(--c) 55%,transparent);background:linear-gradient(150deg,color-mix(in srgb,var(--c) 20%,transparent),color-mix(in srgb,var(--c) 7%,transparent));cursor:pointer;transition:transform .12s,opacity .2s}
.bq-sik:active{transform:scale(.97)}.bq-sik .s{width:34px;height:34px;border-radius:11px;color:var(--c);background:color-mix(in srgb,var(--c) 18%,transparent);border:1px solid color-mix(in srgb,var(--c) 45%,transparent);display:grid;place-items:center}.bq-sik .s svg{width:18px;height:18px}
.bq-s1{--c:#ff6b7a}.bq-s2{--c:#5a9bff}.bq-s3{--c:#ffc526}.bq-s4{--c:#3ee08f}
.bq-siklar.kilit .bq-sik{cursor:default}.bq-siklar.kilit .bq-sik:not(.dg):not(.yn){opacity:.3}
.bq-sik.dg{outline:3px solid #7dffc4;outline-offset:-3px}.bq-sik.yn{outline:3px solid #ff6b7a;outline-offset:-3px;opacity:.8}
.bq-sik .rz{position:absolute;right:9px;top:9px;width:26px;height:26px;border-radius:50%;display:grid;place-items:center}.bq-sik .rz svg{width:15px;height:15px}
.bq-sik.dg .rz{background:#14b874}.bq-sik.yn .rz{background:#d81b4a}
.bq-kazanc{text-align:center;margin-top:12px;font-weight:800;font-size:15px;min-height:22px}.bq-kazanc.e{color:#7dffc4}.bq-kazanc.h{color:#ff9aa5}
.bq-son{border-radius:26px;padding:22px 18px;text-align:center;margin-top:14px;background:var(--bk);border:1px solid var(--bn)}
.bq-son .p{font-size:46px;font-weight:800;font-variant-numeric:tabular-nums;margin-top:6px}.bq-son .p small{font-size:15px;color:#9fb3cc}
.bq-son .r{display:inline-block;margin-top:10px;padding:5px 12px;border-radius:999px;background:#ffc43d22;border:1px solid #ffc43d77;color:#ffd77a;font-weight:800;font-size:12.5px}
.bq-vs{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;margin-top:14px}.bq-vs div{display:flex;flex-direction:column;align-items:center;gap:6px;font-weight:800;text-align:center}
.bq-vs div em{font-style:normal;font-size:24px;color:#fff;font-variant-numeric:tabular-nums}.bq-vs > span{font-weight:800;color:#9fb3cc}
.bq-vs .kz .bq-av{box-shadow:0 0 0 3px #ffd34d}
.bq-btn{display:block;width:100%;text-align:center;border-radius:14px;padding:14px;font:inherit;font-weight:800;font-size:17px;margin-top:12px;color:#06202a;border:0;cursor:pointer;background:var(--bn)}
.bq-btn.ik{background:rgba(34,232,255,.10);color:var(--neonacik,#7ff6ff);border:1px solid rgba(34,232,255,.4);font-size:16px;padding:13px}
.bq-kok{white-space:nowrap;display:inline-block}
.bq-kok-a{position:relative;display:inline-block;line-height:.9;border-top:2px solid currentColor;padding:.1em .07em 0 .05em;margin-left:.62em}
.bq-kok-s{position:absolute;left:-.62em;top:-1px;width:.62em;height:calc(100% + 1px);overflow:visible}
.bq-kes{display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;font-size:.82em;line-height:1.1;margin:0 .12em}
.bq-kes>span:first-child{border-bottom:.1em solid currentColor;padding:0 .2em .06em}.bq-kes>span:last-child{padding:.06em .2em 0}
.bq-sik sup,.bq-soru sup{font-size:.62em;line-height:0}
.bq-sik .bq-kes{font-size:1.12em}.bq-sik .bq-kok{font-size:1.08em}
.bq-gir{animation:bqGir .35s ease-out both}@keyframes bqGir{from{transform:translateY(10px);opacity:0}}
@media (prefers-reduced-motion:reduce){.bq *{animation:none!important;transition:none!important}}
.bq.bq-pn{max-width:none;margin:0 0 18px;padding:0;border:0;border-radius:0;background:none;min-height:0;overflow:visible}
.bqp-yol{color:#6f819c;font-size:12.5px;font-weight:600;margin:0 0 6px}.bqp-yol b{color:#7ff6ff;font-weight:700}
.bqp-hd{display:flex;align-items:center;gap:12px;margin:0 0 4px}.bqp-hd h1{margin:0;font-size:22px;font-weight:800;flex:1;min-width:0;color:#fff;line-height:1.2}
.bqp-gr{width:36px;height:36px;flex:none;border-radius:11px;border:1px solid #2a4468;background:#13233a;color:#7ff6ff;display:grid;place-items:center;cursor:pointer;padding:0;font:inherit}.bqp-gr svg{width:18px;height:18px}
.bqp-cip{border:1px solid #2a4468;background:#13233a;border-radius:999px;padding:6px 12px;color:#cfe0f5;font-size:13px;font-weight:700;white-space:nowrap}
.bqp-sb{color:#9fb3cc;font-size:12.5px;font-weight:700;letter-spacing:.04em;margin:16px 0 8px}
.bq-pn .bq-iki{gap:16px;margin-top:0}.bq-pn .bq-mod{border-radius:20px;min-height:116px}
.bq-pn .bq-sat{border-radius:14px;margin-top:8px}.bq-pn .bqp-sb+.bq-sat{margin-top:0}
.bqp-rek{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}
.bqp-rek div{border-radius:16px;border:1px solid #2a4468;background:#13233a;padding:12px 14px;min-width:0}
.bqp-rek small{display:block;color:#9fb3cc;font-size:12.5px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.bqp-rek b{display:block;font-size:22px;font-weight:800;color:#ffd77a;font-variant-numeric:tabular-nums;margin-top:2px}
.bqp-not{color:#9fb3cc;font-size:12.5px;line-height:1.5;margin-top:16px}
.bq-pn .bq-konu{grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;margin-top:16px}
.bq-pn .bq-konu button{flex-direction:row;align-items:center;gap:12px;border-radius:16px;border:1px solid #2a4468;background:#13233a;padding:12px 14px;font-size:14.5px;min-width:0}
.bq-pn .bq-konu button{min-height:66px}.bq-pn .bq-konu button.ka{grid-column:span 2;border-color:#22e8ff;background:#14304a}
.bqp-iki{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr);gap:16px;align-items:start;margin-top:16px}.bqp-iki>div>.bqp-sb:first-child{margin-top:0}
.bqp-yan{border-radius:16px;border:1px solid #2a4468;background:#13233a;padding:16px;min-width:0}
.bqp-yan-ust{display:flex;justify-content:space-between;align-items:baseline;gap:10px;color:#9fb3cc;font-size:12.5px;font-weight:700}
.bqp-yan-puan{text-align:right;color:#ffd77a;font-size:24px;font-weight:800;font-variant-numeric:tabular-nums;margin-bottom:6px}
.bqp-yan .bq-sat{background:#0f1c2e}.bqp-yan .bqp-not{border-top:1px solid #1d3150;margin-top:14px;padding-top:12px}
@media (max-width:1100px){.bqp-iki{grid-template-columns:1fr}}
.bqk-ik{width:22px;height:22px;flex:none;color:#7ff6ff}
.bqk-ad{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;overflow:hidden;text-overflow:ellipsis}
.bqk-rz{flex:none;font-size:11.5px;font-weight:800;color:#ffd77a;border:1px solid #6b5520;border-radius:999px;padding:2px 8px;white-space:nowrap}
`;
    document.head.appendChild(s);
  }

  // 19 Aralık 2026: öğrenci uygulamasında tam ekran — başlık ve tek Geri sayfanın üst satırında (C.disUst); içerideki geri gizli kalır, dış Geri onu tetikler
  const DIS_AD = { 'BİLGİ YARIŞMASI': 'Bilgi Yarışması', 'MEYDAN OKU': 'Meydan Oku', 'TEK BAŞINA': 'Tek Başına' };
  const ustTel = (baslik, geri) => {
    if (C && typeof C.disUst === 'function') { try { C.disUst(DIS_AD[baslik] || String(baslik || '')); } catch (e) {} return geri ? '<button class="bq-geri" data-geri data-dis style="display:none" aria-hidden="true" tabindex="-1"></button>' : ''; }
    return `<div class="bq-ust">${geri ? `<button class="bq-geri" data-geri data-ustgeri>${IK.geri}Geri</button>` : ''}<b>${esc(baslik)}</b></div>`; };   // 20 Aralık 2026: tek Geri — yazısı her yerde Geri; panelde telefonda üstteki Geri buna basar
  function ust(baslik, geri, sag, yol) {
    if (!pn()) return ustTel(baslik, geri);
    const b = PB[baslik] || baslik, Y = yol || (b === 'Bilgi yarışması' ? ['Atlas Arena', b] : ['Atlas Arena', 'Bilgi yarışması', b]);
    return `<div class="bqp-yol">${Y.map((x, i) => i === Y.length - 1 ? `<b>${esc(x)}</b>` : esc(x)).join(' › ')}</div>
      <div class="bqp-hd">${geri ? `<button class="bqp-gr" data-geri aria-label="${esc(geri)}" title="${esc(geri)}">${IK.geri}</button>` : ''}<h1>${esc(b)}</h1>${sag ? `<span class="bqp-cip">${esc(sag)}</span>` : ''}</div>`;
  }
  const zamanSil = () => { clearTimeout(z); z = 0; };
  function bagla(eylemler) {
    kok.querySelectorAll('[data-geri]').forEach(b => b.onclick = () => (eylemler && eylemler.geri ? eylemler.geri() : anaYukle()));
    Object.entries(eylemler || {}).forEach(([k, f]) => k !== 'geri' && kok.querySelectorAll(`[data-${k}]`).forEach(b => b.onclick = () => f(b.dataset[k], b)));
  }

  // ---------------------------------------------------------------- ana ekran
  async function anaYukle() {
    zamanSil(); ekran = 'ana'; G = null;
    if (!O) kok.innerHTML = `<div class="${kab()}">${ust('BİLGİ YARIŞMASI', C.geri ? 'Atlas Arena' : '')}<div class="bq-bos" style="padding:40px 0;text-align:center">Yükleniyor…</div></div>`, bagla({ geri: geriDon });
    const r = await rpc('umal_bilgi_ozet', {}, true); if (ekran !== 'ana') return;
    if (!r.ok) { kok.innerHTML = `<div class="${kab()}">${ust('BİLGİ YARIŞMASI', C.geri ? 'Atlas Arena' : '')}<div class="bq-bos" style="padding:40px 0;text-align:center">${esc(r.hata)}</div></div>`; bagla({ geri: geriDon }); return; }
    O = r; anaCiz();
  }
  function geriDon() { kapat(); if (C.geri) C.geri(); }
  function duelloSatir(d) {
    const ben = d.oyuncular.find(o => o.ben), o2 = d.oyuncular.find(o => !o.ben);
    let durum, sag = '';
    if (d.durum === 'reddedildi') durum = 'Reddedildi';
    else if (d.durum === 'bitti') { const a = ben ? ben.puan : 0, b = o2 ? o2.puan : 0; durum = a > b ? 'Kazandın' : a < b ? 'Kaybettin' : 'Berabere'; sag = `<em>${a} – ${b}</em>`; }
    else if (ben && !ben.bitti) { durum = d.ben_sahip ? 'Sıra sende' : 'Seni bekliyor'; sag = `<button class="bq-k" data-devam="${d.id}">Oyna</button>`; }
    else durum = 'Rakibin oynaması bekleniyor';
    return `<div class="bq-sat">${av(d.rakip_ad)}<span class="n">${esc(d.rakip_ad || '')}<small>${esc(d.brans)}${zEk(d.seviye)}\u00a0· ${durum}</small></span>${sag}</div>`;
  }
  const oynaKutu = () => {
    const kim = ogr() ? 'Bir öğretmen arkadaşınla' : 'Bir sınıf arkadaşınla';
    const sek = zVar() ? `<div class="bq-et" id="bqZe">Zorluk</div><div class="bq-sek" role="group" aria-labelledby="bqZe">${ZR.map(([n, a]) => `<button type="button" data-zor="${n}" class="${zor === n ? 'secili' : ''}" aria-pressed="${zor === n}">${a}</button>`).join('')}</div>` : '';
    if (window.BQ_TAS === 2) return `${sek ? `<div class="bq-cam" style="margin-top:0">${sek}</div>` : ''}<div class="bq-iki"><button class="bq-mod t" data-tek><i>${IK.tek}</i><b>Tek başına</b><small>10 soru, 15 saniye</small></button><button class="bq-mod d" data-meydan><i>${IK.duello}</i><b>Meydan oku</b><small>${ogr() ? 'Öğretmen' : 'Sınıf'} arkadaşınla</small></button></div>`;
    return `<div class="bq-oyna">${sek}<div class="bq-et" id="bqKe">Kiminle</div><div class="bq-sek" role="group" aria-labelledby="bqKe">${[['tek', 'Tek başına'], ['duello', 'Arkadaşınla']].map(([n, a]) => `<button type="button" data-mod="${n}" class="${mod === n ? 'secili' : ''}" aria-pressed="${mod === n}">${a}</button>`).join('')}</div>
      <div class="bq-ne">${mod === 'tek' ? '10 soru, her soru 15 saniye' : kim + ' aynı 10 soru'}</div><button class="bq-btn" data-basla>Konu seç</button></div>`; };
  const zSec = v => { zor = +v; try { localStorage.setItem('umal_bq_zorluk', String(zor)); } catch (e) {} anaCiz(); };
  function anaCiz() {
    const o = O, rek = Object.entries(o.rekor || {});
    const gelen = (o.gelen || []).map(d => `<div class="bq-sat bq-gir">${av(d.rakip_ad)}<span class="n">${esc(d.rakip_ad)}<small>${esc(d.brans)}${zEk(d.seviye) || '\u00a0· 10 soru'}</small></span>
      <button class="bq-k ik" data-reddet="${d.id}">Reddet</button><button class="bq-k" data-kabul="${d.id}">Oyna</button></div>`).join('');
    const hafta = (o.hafta || []).map((x, i) => `<div class="bq-sat ${x.ben ? 'ben' : ''}"><b style="width:18px;text-align:center">${i + 1}</b>${av(x.ad)}<span class="n">${esc(x.ad)}${x.ben ? ' (sen)' : ''}</span><em>${x.puan}</em></div>`).join('');
    const sinifAd = ogr() ? 'Öğretmenler Odası' : o.ben.sinif;
    if (pn()) {
      const benH = (o.hafta || []).find(x => x.ben), K = (o.konular || []).filter(k => k.n >= 10);
      try { localStorage.setItem('umal_bq_konu_sayi', String(K.length)); } catch (e) {}
      try { const m = Math.max(0, ...rek.map(x => +x[1] || 0)); if (m) localStorage.setItem('umal_bq_rekor', String(m)); } catch (e) {}
      // 15 Aralık 2026: bilgisayarda sayfa tam genişlik; solda oyun ve rekorlar, sağda haftalık sıralama paneli
      kok.innerHTML = `<div class="${kab()}">${ust('BİLGİ YARIŞMASI', C.geri ? 'Atlas Arena' : '')}
        <div class="bqp-iki"><div>
        <div class="bqp-sb">Nasıl oynamak istersin</div>
        ${oynaKutu()}
        ${gelen ? `<div class="bqp-sb">Sana meydan okuyanlar</div>${gelen}` : ''}
        <div class="bqp-sb">Rekorların</div>${rek.length ? `<div class="bqp-rek">${rek.sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div><small>${esc(k)}</small><b>${v}</b></div>`).join('')}</div>` : '<div class="bq-bos">Tek başına oynadıkça her konudaki en yüksek puanın burada görünür.</div>'}
        ${(o.duellolar || []).length ? `<div class="bqp-sb">Düellolar</div>${o.duellolar.map(duelloSatir).join('')}` : ''}
        </div><div class="bqp-yan"><div class="bqp-yan-ust"><span>${esc(sinifAd)} · bu hafta</span>${benH ? '<span>Senin puanın</span>' : ''}</div>
        ${benH ? `<div class="bqp-yan-puan">${benH.puan}</div>` : ''}
        ${hafta || '<div class="bq-bos">Bu hafta henüz kimse oynamadı. İlk sen ol.</div>'}
        <div class="bqp-not">Doğru ve hızlı cevap 500 ile 1000 puan getirir. Üst üste doğrulara ek puan var; yanlış cevap puan götürmez.</div></div></div></div>`;
      bagla({ geri: geriDon, zor: zSec, mod: v => { mod = v; anaCiz(); }, basla: () => konuCiz(mod === 'tek' ? null : 'duello'), tek: () => konuCiz(null), meydan: () => konuCiz('duello'), kabul: id => kabul(id, true), reddet: id => kabul(id, false), devam: id => devam(id) });
      return;
    }
    kok.innerHTML = `<div class="${kab()}">${ust('BİLGİ YARIŞMASI', C.geri ? 'Atlas Arena' : '')}
      ${oynaKutu()}
      ${gelen ? `<div class="bq-cam"><div class="bq-bas">${IK.gelen}Sana meydan okuyanlar</div>${gelen}</div>` : ''}
      <div class="bq-cam"><div class="bq-bas">${IK.kupa}${esc(sinifAd)} · bu hafta</div>${hafta || '<div class="bq-bos">Bu hafta henüz kimse oynamadı. İlk sen ol.</div>'}</div>
      ${(o.duellolar || []).length ? `<div class="bq-cam"><div class="bq-bas">${IK.duello}Düellolar</div>${o.duellolar.map(duelloSatir).join('')}</div>` : ''}
      <div class="bq-cam"><div class="bq-bas">${IK.kupa}Rekorların</div>${rek.length ? `<div class="bq-rek">${rek.sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div><span>${esc(k)}</span><em>${v}</em></div>`).join('')}</div>` : '<div class="bq-bos">Tek başına oynadıkça her konudaki en yüksek puanın burada görünür.</div>'}</div>
      <div class="bq-cam"><div class="bq-bos">Doğru ve hızlı cevap daha çok puan getirir <span style="white-space:nowrap">(500–1000)</span>. Üst üste doğrulara ek puan var; yanlış cevap puan götürmez.</div></div></div>`;
    bagla({ geri: geriDon, zor: zSec, mod: v => { mod = v; anaCiz(); }, basla: () => konuCiz(mod === 'tek' ? null : 'duello'), tek: () => konuCiz(null), meydan: () => konuCiz('duello'), kabul: id => kabul(id, true), reddet: id => kabul(id, false), devam: id => devam(id) });
  }

  // ---------------------------------------------------------------- konu ve rakip seçimi
  // 19 Aralık 2026: Preposition Challenge (kitap oyunları) Tek başına konu listesinde, diğer konularla aynı kutu, alfabe sırasıyla
  const PREP = { ad: 'Preposition Challenge', alt: '13 ünite, 4\u00a0oyun', prep: true };
  function konuCiz(tur) {
    zamanSil(); ekran = 'konu'; konuSec = tur;
    const K = (O.konular || []).filter(k => k.n >= 10).slice();
    if (!tur && C && typeof C.prep === 'function') { const i = K.findIndex(k => k.ad.localeCompare(PREP.ad, 'tr') > 0); K.splice(i < 0 ? K.length : i, 0, PREP); }
    if (zNo()) { const az = K.filter(k => !k.prep && kSay(k) < 10).map(k => Object.assign({}, k, { az: true })); if (az.length) { const v = K.filter(k => k.prep || kSay(k) >= 10); K.length = 0; K.push(...v, ...az); } }   // seçilen seviyede 10 sorusu olmayan konu sonda, soluk ve kapalı
    if (pn()) {
      const rz = ad => O.rekor && O.rekor[ad] ? `<span class="bqk-rz">${tur ? '' : 'Rekor '}${O.rekor[ad]}</span>` : '';
      const dg = (ad, alt, cls) => `<button class="bq-gir${cls || ''}" data-konu="${esc(ad)}">${kik(ad)}<span class="bqk-ad">${esc(ad)}<small>${esc(alt)}</small></span>${rz(ad)}</button>`;
      kok.innerHTML = `<div class="${kab()}">${ust('Konu seç', 'Geri', tur ? '10 soru' : '10 soru · 15 sn', ['Atlas Arena', 'Bilgi yarışması', tur ? 'Meydan oku' : 'Tek başına'])}
        <div class="bq-konu">${dg('Karışık', 'Bütün konulardan', ' ka')}${K.map(k => k.prep ? `<button class="bq-gir" data-prep="1">${kik('İngilizce')}<span class="bqk-ad">${esc(k.ad)}<small>${esc(k.alt)}</small></span></button>` : dg(k.ad, k.n + ' soru')).join('')}</div></div>`;
      bagla({ geri: anaCiz, konu: k => (tur ? rakipCiz(k) : baslat(k, null)), prep: () => C.prep() });
      return;
    }
    const kt = ad => `<span class="bq-kt" style="--c:${krenk(ad)}">${kik(ad)}</span>`;
    kok.innerHTML = `<div class="${kab()}">${ust(tur ? 'MEYDAN OKU' : 'TEK BAŞINA', 'Geri')}<div class="bq-baslik" style="margin-top:0">Konu seç</div><div class="bq-alt">${zNo() ? zAd(zor) + ' sorular' : 'Her seviyeden sorular'}</div>
      <div class="bq-konu"><button class="ka bq-gir" data-konu="Karışık">${kt('Karışık')}<span class="bqk-ad">Karışık<small>Bütün konulardan</small></span></button>
      ${K.map(k => k.prep ? `<button class="bq-gir" data-prep="1">${kt('İngilizce')}<span class="bqk-ad">${esc(k.ad)}<small>${esc(k.alt)}</small></span></button>` : k.az ? `<button disabled>${kt(k.ad)}<span class="bqk-ad">${esc(k.ad)}<small>${kSay(k) ? zAd(zor) + ' soru az' : zAd(zor) + ' soru yok'}</small></span></button>` : `<button class="bq-gir" data-konu="${esc(k.ad)}">${kt(k.ad)}<span class="bqk-ad">${esc(k.ad)}<small>${O.rekor && O.rekor[k.ad] ? 'Rekorun ' + O.rekor[k.ad] : kSay(k) + ' soru'}</small></span></button>`).join('')}</div></div>`;
    bagla({ geri: anaCiz, konu: k => (tur ? rakipCiz(k) : baslat(k, null)), prep: () => C.prep() });
  }
  function rakipCiz(konu, ara) {
    ekran = 'rakip'; const q = (ara || '').toLocaleLowerCase(tr);
    const L = (O.arkadaslar || []).filter(a => !q || a.ad.toLocaleLowerCase(tr).includes(q));
    kok.innerHTML = `<div class="${kab()}">${ust('MEYDAN OKU', 'Geri')}<div class="bq-baslik">${ogr() ? 'Kime meydan okuyorsunuz?' : 'Kime meydan okuyorsun?'}</div><div class="bq-alt">${esc(konu)}${zEk(zNo())} · 10 soru. Önce sen oynarsın; arkadaşın istediği zaman oynar, ikiniz de bitirince sonuç açılır.</div>
      <input class="bq-ara" placeholder="Ara" value="${esc(ara || '')}" autocomplete="off"><div class="bq-ark">${L.map(a => `<button data-rakip="${esc(a.no)}">${av(a.ad)}<span>${esc(a.ad)}</span></button>`).join('') || '<div class="bq-bos">Kimse bulunamadı.</div>'}</div></div>`;
    bagla({ geri: () => konuCiz('duello'), rakip: no => baslat(konu, no) });
    const inp = kok.querySelector('.bq-ara'); inp.oninput = () => { const v = inp.value, p = inp.selectionStart; rakipCiz(konu, v); const i2 = kok.querySelector('.bq-ara'); i2.focus(); try { i2.setSelectionRange(p, p); } catch (e) {} };
  }

  // ---------------------------------------------------------------- oyun
  async function baslat(konu, rakip, z1) {
    if (mesgul) return; mesgul = true; const z0 = z1 == null ? zNo() : z1;
    const r = await rpc('umal_bilgi_baslat', Object.assign({ p_brans: konu, p_rakip: rakip }, z0 ? { p_seviye: z0 } : {}), true); mesgul = false;
    if (!r.ok) { uyar(r.hata || 'Oyun başlatılamadı.'); return; }
    G = { oyun: r.oyun, token: r.token, no: r.no, konu, rakip, zor: z0, sonuclar: [] }; soruAl();
  }
  async function kabul(id, evet) {
    if (mesgul) return; mesgul = true;
    const r = await rpc('umal_bilgi_kabul', { p_oyun: id, p_kabul: evet }, true); mesgul = false;
    if (!r.ok) { uyar(r.hata || 'Olmadı.'); anaYukle(); return; }
    if (!evet) { anaYukle(); return; }
    const d = [].concat(O.gelen || [], O.duellolar || []).find(x => x.id === id);
    G = { oyun: r.oyun, token: r.token, no: r.no, konu: d ? d.brans : '', zor: d ? d.seviye || 0 : 0, rakip: true, sonuclar: [] }; soruAl();
  }
  async function devam(id) { return kabul(id, true).catch(() => {}); }
  async function soruAl() {
    zamanSil(); ekran = 'oyun'; secilen = null;
    const r = await rpc('umal_bilgi_oyun_soru', { p_oyun: G.oyun, p_no: G.no, p_token: G.token });
    if (ekran !== 'oyun' || !kok.isConnected) return;
    if (!r.ok) { if (r.ag) { kok.innerHTML = `<div class="${kab()}">${ust(esc(G.konu), 'Çık')}<div class="bq-bos" style="padding:40px 0;text-align:center">Bağlantı koptu.<br><button class="bq-btn" data-tekrar>Yeniden dene</button></div></div>`; bagla({ geri: anaYukle, tekrar: soruAl }); return; }
      uyar(r.hata); anaYukle(); return; }
    if (r.bitti) { sonucCiz(r.sonuc); return; }
    S = r; S.basla = performance.now() - (SURE - r.kalan); oyunCiz();
    z = setTimeout(() => cevapla(0), Math.max(0, r.kalan) + 150);
  }
  function oyunCiz(sonuc) {
    const s = S, kalan = Math.max(0, SURE - (performance.now() - s.basla));
    const il = Array.from({ length: s.n }, (_, i) => `<i class="${G.sonuclar[i] === true ? 'd' : G.sonuclar[i] === false ? 'y' : i === s.i ? 's' : ''}"></i>`).join('');
    const kilit = !!sonuc, sk = s.soru.siklar.map((t, i) => {
      const n = i + 1, dg = kilit && sonuc.dogru_sik === n, yn = kilit && secilen === n && !sonuc.dogru;
      return `<button class="bq-sik bq-s${n}${dg ? ' dg' : ''}${yn ? ' yn' : ''}" data-sik="${n}"><span class="s">${SEKIL[i]}</span><span>${mat(t)}</span>${dg ? `<span class="rz">${IK.tik}</span>` : yn ? `<span class="rz">${IK.carpi}</span>` : ''}</button>`; }).join('');
    const halka = kilit ? '' : `<div class="bq-halka"><svg viewBox="0 0 88 88"><circle cx="44" cy="44" r="40" fill="none" stroke="#ffffff18" stroke-width="7"/><circle class="on" cx="44" cy="44" r="40" fill="none" stroke="#22e8ff" stroke-width="7" stroke-linecap="round" style="animation-duration:${kalan}ms;stroke-dashoffset:${251.3 * (1 - kalan / SURE)}"/></svg><b data-sn>${Math.ceil(kalan / 1000)}</b></div>`;
    const kaz = kilit ? (sonuc.dogru ? `<div class="bq-kazanc e">Doğru · +${sonuc.puan}${sonuc.seri > 1 ? ' · ' + sonuc.seri + ' seri' : ''}</div>` : `<div class="bq-kazanc h">${secilen ? 'Yanlış' : 'Süre doldu'}</div>`) : '<div class="bq-kazanc"></div>';
    kok.innerHTML = `<div class="${kab()}">${ust(G.konu || 'Bilgi yarışması', 'Çık')}<div class="bq-ilerle">${il}</div>
      <div class="bq-bilgi"><span>Soru <b>${s.i + 1}</b> / ${s.n}${zEk(G.zor)}</span><span>Puan <b>${kilit ? sonuc.toplam : s.puan}</b></span></div>${halka}
      <div class="bq-soru">${mat(s.soru.metin)}</div>${s.soru.resim ? `<img class="bq-resim" src="${esc(resimYol(s.soru.resim))}" alt="">` : ''}
      <div class="bq-siklar${kilit ? ' kilit' : ''}">${sk}</div>${kaz}</div>`;
    bagla({ geri: () => cik() });
    if (!kilit) {
      kok.querySelectorAll('[data-sik]').forEach(b => b.onclick = () => cevapla(+b.dataset.sik));
      const sn = kok.querySelector('[data-sn]'); const t = () => { if (ekran !== 'oyun' || secilen !== null || !sn.isConnected) return; const k = Math.max(0, SURE - (performance.now() - s.basla)); sn.textContent = Math.ceil(k / 1000); if (k > 0) setTimeout(t, 250); }; setTimeout(t, 250);
    }
  }
  const resimYol = r => (C.kokYol || (ogr() ? 'oyun/' : '../oyun/')) + r;
  async function cevapla(n) {
    if (ekran !== 'oyun' || !S || secilen !== null || mesgul || !kok.isConnected) { if (!kok.isConnected) kapat(); return; }
    zamanSil(); secilen = n; mesgul = true;
    kok.querySelectorAll('[data-sik]').forEach(b => { b.disabled = true; if (+b.dataset.sik === n) { b.style.outline = '3px solid #fff'; b.style.outlineOffset = '-3px'; } });
    let r = await rpc('umal_bilgi_cevapla', { p_oyun: G.oyun, p_no: G.no, p_token: G.token, p_i: S.i, p_secim: n });
    if (!r.ok && r.ag) r = await rpc('umal_bilgi_cevapla', { p_oyun: G.oyun, p_no: G.no, p_token: G.token, p_i: S.i, p_secim: n });
    mesgul = false;
    if (ekran !== 'oyun') return;
    if (!r.ok) { if (r.yenile) { soruAl(); return; } uyar(r.hata || 'Cevap gönderilemedi.'); secilen = null; soruAl(); return; }
    G.sonuclar[S.i] = !!r.dogru; oyunCiz(r);
    z = setTimeout(() => { if (r.bitti) sonucCiz(r.sonuc); else soruAl(); }, r.dogru ? 1300 : 1900);
  }
  async function cik() {
    const ok = await (C.onayla ? C.onayla('Oyundan çıkılsın mı? Kaldığın yerden devam edemezsin; cevaplamadığın sorular boş sayılır.') : Promise.resolve(confirm('Oyundan çıkılsın mı?')));
    if (!ok) return; zamanSil(); ekran = 'kapali'; anaYukle();
  }
  function sonucCiz(d) {
    zamanSil(); ekran = 'sonuc';
    const ben = (d.oyuncular || []).find(o => o.ben) || { puan: 0, dogru: 0 }, o2 = (d.oyuncular || []).find(o => !o.ben);
    const eskiRekor = O && O.rekor ? O.rekor[d.brans] : null, rekor = d.tur === 'tek' && ben.puan > 0 && (!eskiRekor || ben.puan > eskiRekor);
    let govde;
    if (d.tur === 'duello') {
      if (o2 && o2.bitti && d.durum === 'bitti') {
        const a = ben.puan, b = o2.puan, s = a > b ? 'Kazandın' : a < b ? 'Kaybettin' : 'Berabere';
        govde = `<div class="bq-son bq-gir"><div style="font-size:24px;font-weight:800">${s}</div><div class="bq-vs"><div class="${a >= b ? 'kz' : ''}">${av(ben.ad)}<span>Sen</span><em>${a}</em><small>${ben.dogru} doğru</small></div><span>VS</span>
          <div class="${b >= a ? 'kz' : ''}">${av(o2.ad)}<span>${esc(o2.ad)}</span><em>${b}</em><small>${o2.dogru} doğru</small></div></div></div>`;
      } else govde = `<div class="bq-son bq-gir"><div class="bq-alt">Senin puanın</div><div class="p">${ben.puan}</div><div class="bq-alt">${ben.dogru} / 10 doğru</div>
          <div class="bq-alt" style="margin-top:12px">${esc(d.rakip_ad || 'Rakibin')} oynayınca sonuç burada ve Düellolar listesinde görünür.</div></div>`;
    } else govde = `<div class="bq-son bq-gir"><div class="bq-alt">${esc(d.brans)}${zEk(d.seviye)}</div><div class="p">${ben.puan}<small> puan</small></div><div class="bq-alt">${ben.dogru} / 10 doğru</div>${rekor ? '<div class="r">Yeni rekor</div>' : eskiRekor ? `<div class="bq-alt" style="margin-top:8px">Rekorun: ${eskiRekor}</div>` : ''}</div>`;
    kok.innerHTML = `<div class="${kab()}">${ust('BİLGİ YARIŞMASI', 'Ana ekran')}${govde}
      ${d.tur === 'tek' ? `<button class="bq-btn" data-yine="${esc(d.brans)}">Yeniden oyna</button>` : ''}<button class="bq-btn ik" data-ana>Ana ekran</button></div>`;
    O = null; bagla({ geri: anaYukle, ana: anaYukle, yine: k => baslat(k, null, d.seviye || 0) });
  }

  document.addEventListener('visibilitychange', () => { if (!document.hidden && ekran === 'oyun' && G && kok && kok.isConnected && secilen === null) soruAl(); });

  function ac(c) { C = c; kok = c.kok; stil(); O = null; G = null; anaYukle(); }
  function kapat() { zamanSil(); ekran = 'kapali'; G = null; }
  window.UmalBilgiOyun = { ac, kapat };
})();
