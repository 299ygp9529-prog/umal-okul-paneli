/* Bilgi yarışması — telefonda tek başına ya da düello (5 Aralık 2026). Öğrenci: Atlas Arena ekranından; öğretmen: panelde Atlas Arena bölümünden.
   Sorular tahtadaki bilgi yarışmasının havuzundan (sunucu: umal_arena_soru). Zaman sunucuda tutulur; her soru için iki kısa istek (soruyu al, cevabı gönder).
   Canlı bağlantı açılmaz. Ağır efekt yok: bulanıklık yok, sonsuz animasyon yok; yalnız süre halkası ve kısa giriş geçişleri.
   ac({ sb, kok, no(), kod(), uyar, geri, ogretmen }) — öğretmende no() ve kod() boş döner, kimlik panel oturumundandır. */
(function () {
  'use strict';
  let C = null, kok = null, ekran = 'kapali', O = null, G = null, S = null, z = 0, mesgul = false, secilen = null, konuSec = null;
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
  // simgeler (dolgulu, iki tonlu)
  const IK = {
    tek: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4.2" fill="#fff"/><path d="M4 20.5c0-4.2 3.6-7 8-7s8 2.8 8 7z" fill="#ffffffaa"/></svg>',
    duello: '<svg viewBox="0 0 24 24"><path d="M3 3h5l9 9-2 2-9-9z" fill="#fff"/><path d="M21 3h-5l-9 9 2 2 9-9z" fill="#ffffffaa"/><path d="m5 16 3 3-2.5 2.5-3-3zM19 16l-3 3 2.5 2.5 3-3z" fill="#fff"/></svg>',
    kupa: '<svg viewBox="0 0 24 24"><path d="M7 3h10v5a5 5 0 0 1-10 0z" fill="#ffd34d"/><path d="M4 5h3v3a3 3 0 0 1-3-3zM20 5h-3v3a3 3 0 0 0 3-3z" fill="#e0a21a"/><path d="M10 14h4v3h3v3H7v-3h3z" fill="#e0a21a"/></svg>',
    gelen: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="3" fill="#22e8ff"/><path d="m4 7 8 6 8-6" fill="none" stroke="#0b1430" stroke-width="2" stroke-linecap="round"/></svg>',
    tik: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    carpi: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round"><path d="m6.5 6.5 11 11M17.5 6.5l-11 11"/></svg>',
    geri: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  };
  const SEKIL = ['<svg viewBox="0 0 24 24"><path d="M12 3.5 21.5 20h-19z" fill="#fff"/></svg>', '<svg viewBox="0 0 24 24"><path d="M12 2.5 21.5 12 12 21.5 2.5 12z" fill="#fff"/></svg>',
    '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#fff"/></svg>', '<svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="3" fill="#fff"/></svg>'];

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
.bq{max-width:520px;margin:0 auto 18px;border-radius:30px;padding:16px 15px 20px;position:relative;overflow:hidden;color:#eef4ff;min-height:72vh;font-size:14px;
 background:radial-gradient(120% 55% at 50% -10%,#1d3a7a 0%,#0b1430 45%,#060b1a 100%);border:1px solid #24345a}
.bq-ust{display:flex;align-items:center;gap:10px}.bq-ust b{font-weight:800;letter-spacing:.08em;font-size:14px;flex:1}
.bq-geri{display:inline-flex;align-items:center;gap:6px;height:36px;padding:0 14px 0 10px;border-radius:999px;background:#ffffff12;border:1px solid #ffffff24;color:#eef4ff;font:inherit;font-weight:700;font-size:13px;cursor:pointer;white-space:nowrap}
.bq-geri svg{width:16px;height:16px}
.bq-iki{display:grid;grid-template-columns:1fr 1fr;gap:11px;margin-top:14px}
.bq-mod{border:0;border-radius:24px;padding:16px 14px;text-align:left;color:#fff;font:inherit;cursor:pointer;min-height:128px;display:flex;flex-direction:column;justify-content:space-between;gap:8px;
 box-shadow:0 10px 22px #0007,inset 0 2px 0 #ffffff55,inset 0 -6px 0 #00000033}
.bq-mod.t{background:linear-gradient(150deg,#22e8ff,#2348d8)}.bq-mod.d{background:linear-gradient(150deg,#ff5f6d,#a35cff)}
.bq-mod i{width:42px;height:42px;border-radius:14px;background:#ffffff2b;display:grid;place-items:center}.bq-mod i svg{width:24px;height:24px}
.bq-mod b{font-size:18px;font-weight:800;display:block}.bq-mod small{font-size:12px;opacity:.9;font-weight:600}
.bq-cam{background:linear-gradient(160deg,#16244a,#0c1632);border:1px solid #ffffff1c;border-radius:22px;padding:14px 15px;margin-top:12px}
.bq-bas{display:flex;align-items:center;gap:8px;font-weight:800;font-size:14px;margin-bottom:8px}.bq-bas svg{width:20px;height:20px}
.bq-bos{color:#9fb3cc;font-size:13px;line-height:1.5}
.bq-av{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:11.5px;color:#fff;font-style:normal;flex:none;background:linear-gradient(140deg,var(--a),var(--b))}
.bq-sat{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:16px;background:#ffffff0a;border:1px solid #ffffff14;margin-top:7px}
.bq-sat.ben{border-color:#22e8ff;background:linear-gradient(90deg,#22e8ff26,#a35cff14)}
.bq-sat .n{flex:1;min-width:0;font-weight:700}.bq-sat .n small{display:block;color:#9fb3cc;font-weight:600;font-size:11.5px}.bq-sat em{font-style:normal;font-weight:800;color:#7ff6ff;font-variant-numeric:tabular-nums}
.bq-k{display:inline-flex;align-items:center;justify-content:center;border:0;border-radius:12px;padding:9px 14px;font:inherit;font-weight:800;font-size:13px;cursor:pointer;color:#071020;background:linear-gradient(90deg,#22e8ff,#a35cff);white-space:nowrap}
.bq-k.ik{background:#ffffff14;color:#eef4ff;border:1px solid #ffffff26}
.bq-rek{display:grid;grid-template-columns:1fr 1fr;gap:7px}.bq-rek div{background:#ffffff0a;border:1px solid #ffffff14;border-radius:14px;padding:8px 10px;font-weight:700;font-size:13px;display:flex;justify-content:space-between;gap:8px}
.bq-rek em{font-style:normal;color:#ffd77a;font-weight:800}
.bq-konu{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:14px}
.bq-konu button{border:1px solid #ffffff24;background:#ffffff0d;color:#eef4ff;border-radius:18px;padding:14px 12px;font:inherit;font-weight:800;font-size:15px;text-align:left;cursor:pointer;display:flex;flex-direction:column;gap:3px}
.bq-konu button small{color:#9fb3cc;font-weight:600;font-size:11.5px}.bq-konu button.ka{grid-column:1 / -1;background:linear-gradient(90deg,#22e8ff22,#a35cff22);border-color:#22e8ff77}
.bq-ara{width:100%;margin-top:12px;border-radius:14px;border:1px solid #ffffff2a;background:#ffffff10;color:#fff;font:inherit;font-size:15px;padding:12px 14px;box-sizing:border-box}
.bq-ark{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}
.bq-ark button{display:flex;align-items:center;gap:8px;border:1px solid #ffffff1c;background:#ffffff0a;color:#eef4ff;border-radius:16px;padding:8px 10px;font:inherit;font-weight:700;font-size:13px;cursor:pointer;text-align:left;min-width:0}
.bq-ark button span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bq-baslik{font-size:22px;font-weight:800;margin-top:14px;line-height:1.2}.bq-alt{color:#9fb3cc;font-size:13px;margin-top:4px}
.bq-ilerle{display:flex;gap:4px;margin-top:12px}.bq-ilerle i{flex:1;height:5px;border-radius:3px;background:#ffffff14}.bq-ilerle i.d{background:#2be89c}.bq-ilerle i.y{background:#ff5f6d}.bq-ilerle i.s{background:#22e8ff}
.bq-bilgi{display:flex;justify-content:space-between;color:#9fb3cc;font-weight:700;font-size:12.5px;margin-top:10px}.bq-bilgi b{color:#fff}
.bq-halka{width:84px;height:84px;margin:10px auto 0;position:relative}.bq-halka svg{position:absolute;inset:0;transform:rotate(-90deg)}
.bq-halka circle.on{stroke-dasharray:251.3;animation:bqHalka linear forwards}@keyframes bqHalka{to{stroke-dashoffset:251.3}}
.bq-halka b{position:absolute;inset:0;display:grid;place-items:center;font-size:30px;font-weight:800;font-variant-numeric:tabular-nums}
.bq-soru{font-size:19px;font-weight:800;line-height:1.38;text-align:center;margin:12px 4px 14px}
.bq-resim{display:block;margin:0 auto 14px;max-width:62%;max-height:150px;border-radius:10px;box-shadow:0 6px 18px #0008;background:#fff}
.bq-siklar{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.bq-sik{min-height:104px;border-radius:20px;padding:11px;display:flex;flex-direction:column;justify-content:space-between;align-items:flex-start;gap:8px;font:inherit;font-weight:800;font-size:15px;line-height:1.25;color:#fff;text-align:left;
 position:relative;border:0;cursor:pointer;box-shadow:0 10px 22px #0007,inset 0 2px 0 #ffffff55,inset 0 -6px 0 #00000033;transition:transform .12s,opacity .2s}
.bq-sik:active{transform:scale(.97)}.bq-sik .s{width:32px;height:32px;border-radius:11px;background:#ffffff26;display:grid;place-items:center}.bq-sik .s svg{width:18px;height:18px}
.bq-s1{background:linear-gradient(150deg,#ff5f6d,#d81b4a)}.bq-s2{background:linear-gradient(150deg,#4f8cff,#2348d8)}.bq-s3{background:linear-gradient(150deg,#ffc94a,#e07b00)}.bq-s4{background:linear-gradient(150deg,#34d399,#0f8a5f)}
.bq-siklar.kilit .bq-sik{cursor:default}.bq-siklar.kilit .bq-sik:not(.dg):not(.yn){opacity:.3}
.bq-sik.dg{outline:3px solid #7dffc4;outline-offset:2px}.bq-sik.yn{outline:3px solid #fff;outline-offset:2px;opacity:.75}
.bq-sik .rz{position:absolute;right:9px;top:9px;width:26px;height:26px;border-radius:50%;display:grid;place-items:center}.bq-sik .rz svg{width:15px;height:15px}
.bq-sik.dg .rz{background:#14b874}.bq-sik.yn .rz{background:#d81b4a}
.bq-kazanc{text-align:center;margin-top:12px;font-weight:800;font-size:15px;min-height:22px}.bq-kazanc.e{color:#7dffc4}.bq-kazanc.h{color:#ff9aa5}
.bq-son{border-radius:26px;padding:22px 18px;text-align:center;margin-top:14px;background:radial-gradient(80% 100% at 50% 0%,#22e8ff33,transparent 70%),linear-gradient(160deg,#16244a,#0c1632);border:1px solid #22e8ff66}
.bq-son .p{font-size:46px;font-weight:800;font-variant-numeric:tabular-nums;margin-top:6px}.bq-son .p small{font-size:15px;color:#9fb3cc}
.bq-son .r{display:inline-block;margin-top:10px;padding:5px 12px;border-radius:999px;background:#ffc43d22;border:1px solid #ffc43d77;color:#ffd77a;font-weight:800;font-size:12.5px}
.bq-vs{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;margin-top:14px}.bq-vs div{display:flex;flex-direction:column;align-items:center;gap:6px;font-weight:800;text-align:center}
.bq-vs div em{font-style:normal;font-size:24px;color:#fff;font-variant-numeric:tabular-nums}.bq-vs > span{font-weight:800;color:#9fb3cc}
.bq-vs .kz .bq-av{box-shadow:0 0 0 3px #ffd34d}
.bq-btn{display:block;width:100%;text-align:center;border-radius:18px;padding:15px;font:inherit;font-weight:800;font-size:16px;margin-top:14px;color:#071020;border:0;cursor:pointer;
 background:linear-gradient(90deg,#22e8ff,#5aa8ff 50%,#a35cff);box-shadow:0 10px 26px #22e8ff44,inset 0 2px 0 #ffffff88,inset 0 -4px 0 #0003}
.bq-btn.ik{background:#ffffff12;color:#fff;box-shadow:none;border:1px solid #ffffff26;font-size:15px;padding:13px}
.bq-kok{white-space:nowrap;display:inline-block}
.bq-kok-a{position:relative;display:inline-block;line-height:.9;border-top:2px solid currentColor;padding:.1em .07em 0 .05em;margin-left:.62em}
.bq-kok-s{position:absolute;left:-.62em;top:-1px;width:.62em;height:calc(100% + 1px);overflow:visible}
.bq-kes{display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;font-size:.82em;line-height:1.1;margin:0 .12em}
.bq-kes>span:first-child{border-bottom:.1em solid currentColor;padding:0 .2em .06em}.bq-kes>span:last-child{padding:.06em .2em 0}
.bq-sik sup,.bq-soru sup{font-size:.62em;line-height:0}
.bq-sik .bq-kes{font-size:1.12em}.bq-sik .bq-kok{font-size:1.08em}
.bq-gir{animation:bqGir .35s ease-out both}@keyframes bqGir{from{transform:translateY(10px);opacity:0}}
@media (prefers-reduced-motion:reduce){.bq *{animation:none!important;transition:none!important}}
`;
    document.head.appendChild(s);
  }

  const ust = (baslik, geri) => `<div class="bq-ust">${geri ? `<button class="bq-geri" data-geri>${IK.geri}${esc(geri)}</button>` : ''}<b>${esc(baslik)}</b></div>`;
  const zamanSil = () => { clearTimeout(z); z = 0; };
  function bagla(eylemler) {
    kok.querySelectorAll('[data-geri]').forEach(b => b.onclick = () => (eylemler && eylemler.geri ? eylemler.geri() : anaYukle()));
    Object.entries(eylemler || {}).forEach(([k, f]) => k !== 'geri' && kok.querySelectorAll(`[data-${k}]`).forEach(b => b.onclick = () => f(b.dataset[k], b)));
  }

  // ---------------------------------------------------------------- ana ekran
  async function anaYukle() {
    zamanSil(); ekran = 'ana'; G = null;
    if (!O) kok.innerHTML = `<div class="bq">${ust('BİLGİ YARIŞMASI', C.geri ? 'Atlas Arena' : '')}<div class="bq-bos" style="padding:40px 0;text-align:center">Yükleniyor…</div></div>`, bagla({ geri: geriDon });
    const r = await rpc('umal_bilgi_ozet', {}, true); if (ekran !== 'ana') return;
    if (!r.ok) { kok.innerHTML = `<div class="bq">${ust('BİLGİ YARIŞMASI', C.geri ? 'Atlas Arena' : '')}<div class="bq-bos" style="padding:40px 0;text-align:center">${esc(r.hata)}</div></div>`; bagla({ geri: geriDon }); return; }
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
    return `<div class="bq-sat">${av(d.rakip_ad)}<span class="n">${esc(d.rakip_ad || '')}<small>${esc(d.brans)} · ${durum}</small></span>${sag}</div>`;
  }
  function anaCiz() {
    const o = O, rek = Object.entries(o.rekor || {});
    const gelen = (o.gelen || []).map(d => `<div class="bq-sat bq-gir">${av(d.rakip_ad)}<span class="n">${esc(d.rakip_ad)}<small>${esc(d.brans)} · 10 soru</small></span>
      <button class="bq-k ik" data-reddet="${d.id}">Reddet</button><button class="bq-k" data-kabul="${d.id}">Oyna</button></div>`).join('');
    const hafta = (o.hafta || []).map((x, i) => `<div class="bq-sat ${x.ben ? 'ben' : ''}"><b style="width:18px;text-align:center">${i + 1}</b>${av(x.ad)}<span class="n">${esc(x.ad)}${x.ben ? ' (sen)' : ''}</span><em>${x.puan}</em></div>`).join('');
    const sinifAd = ogr() ? 'Öğretmenler Odası' : o.ben.sinif;
    kok.innerHTML = `<div class="bq">${ust('BİLGİ YARIŞMASI', C.geri ? 'Atlas Arena' : '')}
      <div class="bq-iki"><button class="bq-mod t" data-tek><i>${IK.tek}</i><span><b>Tek başına</b><small>10 soru · her soru 15 sn</small></span></button>
      <button class="bq-mod d" data-meydan><i>${IK.duello}</i><span><b>Meydan oku</b><small>${ogr() ? 'Bir öğretmen arkadaşınla' : 'Bir sınıf arkadaşınla'} aynı 10 soru</small></span></button></div>
      ${gelen ? `<div class="bq-cam"><div class="bq-bas">${IK.gelen}Sana meydan okuyanlar</div>${gelen}</div>` : ''}
      <div class="bq-cam"><div class="bq-bas">${IK.kupa}${esc(sinifAd)} · bu hafta</div>${hafta || '<div class="bq-bos">Bu hafta henüz kimse oynamadı. İlk sen ol.</div>'}</div>
      ${(o.duellolar || []).length ? `<div class="bq-cam"><div class="bq-bas">${IK.duello.replace(/#fff(?:fff)?aa?/g, '#a35cff').replace(/fill="#fff"/g, 'fill="#ff5f6d"')}Düellolar</div>${o.duellolar.map(duelloSatir).join('')}</div>` : ''}
      <div class="bq-cam"><div class="bq-bas">${IK.kupa}Rekorların</div>${rek.length ? `<div class="bq-rek">${rek.sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div><span>${esc(k)}</span><em>${v}</em></div>`).join('')}</div>` : '<div class="bq-bos">Tek başına oynadıkça her konudaki en yüksek puanın burada görünür.</div>'}</div>
      <div class="bq-cam"><div class="bq-bos">Doğru ve hızlı cevap daha çok puan getirir (500–1000). Üst üste doğrulara ek puan var; yanlış cevap puan götürmez.</div></div></div>`;
    bagla({ geri: geriDon, tek: () => konuCiz(null), meydan: () => konuCiz('duello'), kabul: id => kabul(id, true), reddet: id => kabul(id, false), devam: id => devam(id) });
  }

  // ---------------------------------------------------------------- konu ve rakip seçimi
  function konuCiz(tur) {
    zamanSil(); ekran = 'konu'; konuSec = tur;
    const K = (O.konular || []).filter(k => k.n >= 10);
    kok.innerHTML = `<div class="bq">${ust(tur ? 'MEYDAN OKU' : 'TEK BAŞINA', 'Geri')}<div class="bq-baslik">Konu seç</div>
      <div class="bq-konu"><button class="ka bq-gir" data-konu="Karışık">Karışık<small>Bütün konulardan</small></button>
      ${K.map(k => `<button class="bq-gir" data-konu="${esc(k.ad)}">${esc(k.ad)}<small>${k.n} soru${O.rekor && O.rekor[k.ad] ? ' · rekorun ' + O.rekor[k.ad] : ''}</small></button>`).join('')}</div></div>`;
    bagla({ geri: anaCiz, konu: k => (tur ? rakipCiz(k) : baslat(k, null)) });
  }
  function rakipCiz(konu, ara) {
    ekran = 'rakip'; const q = (ara || '').toLocaleLowerCase(tr);
    const L = (O.arkadaslar || []).filter(a => !q || a.ad.toLocaleLowerCase(tr).includes(q));
    kok.innerHTML = `<div class="bq">${ust('MEYDAN OKU', 'Geri')}<div class="bq-baslik">${ogr() ? 'Kime meydan okuyorsunuz?' : 'Kime meydan okuyorsun?'}</div><div class="bq-alt">${esc(konu)} · 10 soru. Önce sen oynarsın; arkadaşın istediği zaman oynar, ikiniz de bitirince sonuç açılır.</div>
      <input class="bq-ara" placeholder="Ara" value="${esc(ara || '')}" autocomplete="off"><div class="bq-ark">${L.map(a => `<button data-rakip="${esc(a.no)}">${av(a.ad)}<span>${esc(a.ad)}</span></button>`).join('') || '<div class="bq-bos">Kimse bulunamadı.</div>'}</div></div>`;
    bagla({ geri: () => konuCiz('duello'), rakip: no => baslat(konu, no) });
    const inp = kok.querySelector('.bq-ara'); inp.oninput = () => { const v = inp.value, p = inp.selectionStart; rakipCiz(konu, v); const i2 = kok.querySelector('.bq-ara'); i2.focus(); try { i2.setSelectionRange(p, p); } catch (e) {} };
  }

  // ---------------------------------------------------------------- oyun
  async function baslat(konu, rakip) {
    if (mesgul) return; mesgul = true;
    const r = await rpc('umal_bilgi_baslat', { p_brans: konu, p_rakip: rakip }, true); mesgul = false;
    if (!r.ok) { uyar(r.hata || 'Oyun başlatılamadı.'); return; }
    G = { oyun: r.oyun, token: r.token, no: r.no, konu, rakip, sonuclar: [] }; soruAl();
  }
  async function kabul(id, evet) {
    if (mesgul) return; mesgul = true;
    const r = await rpc('umal_bilgi_kabul', { p_oyun: id, p_kabul: evet }, true); mesgul = false;
    if (!r.ok) { uyar(r.hata || 'Olmadı.'); anaYukle(); return; }
    if (!evet) { anaYukle(); return; }
    const d = (O.gelen || []).find(x => x.id === id);
    G = { oyun: r.oyun, token: r.token, no: r.no, konu: d ? d.brans : '', rakip: true, sonuclar: [] }; soruAl();
  }
  async function devam(id) { return kabul(id, true).catch(() => {}); }
  async function soruAl() {
    zamanSil(); ekran = 'oyun'; secilen = null;
    const r = await rpc('umal_bilgi_oyun_soru', { p_oyun: G.oyun, p_no: G.no, p_token: G.token });
    if (ekran !== 'oyun' || !kok.isConnected) return;
    if (!r.ok) { if (r.ag) { kok.innerHTML = `<div class="bq">${ust(esc(G.konu), 'Çık')}<div class="bq-bos" style="padding:40px 0;text-align:center">Bağlantı koptu.<br><button class="bq-btn" data-tekrar>Yeniden dene</button></div></div>`; bagla({ geri: anaYukle, tekrar: soruAl }); return; }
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
    const halka = kilit ? '' : `<div class="bq-halka"><svg viewBox="0 0 88 88"><circle cx="44" cy="44" r="40" fill="none" stroke="#ffffff18" stroke-width="7"/><circle class="on" cx="44" cy="44" r="40" fill="none" stroke="#ffc43d" stroke-width="7" stroke-linecap="round" style="animation-duration:${kalan}ms;stroke-dashoffset:${251.3 * (1 - kalan / SURE)}"/></svg><b data-sn>${Math.ceil(kalan / 1000)}</b></div>`;
    const kaz = kilit ? (sonuc.dogru ? `<div class="bq-kazanc e">Doğru · +${sonuc.puan}${sonuc.seri > 1 ? ' · ' + sonuc.seri + ' seri' : ''}</div>` : `<div class="bq-kazanc h">${secilen ? 'Yanlış' : 'Süre doldu'}</div>`) : '<div class="bq-kazanc"></div>';
    kok.innerHTML = `<div class="bq">${ust(G.konu || 'Bilgi yarışması', 'Çık')}<div class="bq-ilerle">${il}</div>
      <div class="bq-bilgi"><span>Soru <b>${s.i + 1}</b> / ${s.n}</span><span>Puan <b>${kilit ? sonuc.toplam : s.puan}</b></span></div>${halka}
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
    kok.querySelectorAll('[data-sik]').forEach(b => { b.disabled = true; if (+b.dataset.sik === n) b.style.outline = '3px solid #fff'; });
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
    } else govde = `<div class="bq-son bq-gir"><div class="bq-alt">${esc(d.brans)}</div><div class="p">${ben.puan}<small> puan</small></div><div class="bq-alt">${ben.dogru} / 10 doğru</div>${rekor ? '<div class="r">Yeni rekor</div>' : eskiRekor ? `<div class="bq-alt" style="margin-top:8px">Rekorun: ${eskiRekor}</div>` : ''}</div>`;
    kok.innerHTML = `<div class="bq">${ust('BİLGİ YARIŞMASI', 'Ana ekran')}${govde}
      ${d.tur === 'tek' ? `<button class="bq-btn" data-yine="${esc(d.brans)}">Yeniden oyna</button>` : ''}<button class="bq-btn ik" data-ana>Ana ekran</button></div>`;
    O = null; bagla({ geri: anaYukle, ana: anaYukle, yine: k => baslat(k, null) });
  }

  document.addEventListener('visibilitychange', () => { if (!document.hidden && ekran === 'oyun' && G && kok && kok.isConnected && secilen === null) soruAl(); });

  function ac(c) { C = c; kok = c.kok; stil(); O = null; G = null; anaYukle(); }
  function kapat() { zamanSil(); ekran = 'kapali'; G = null; }
  window.UmalBilgiOyun = { ac, kapat };
})();
